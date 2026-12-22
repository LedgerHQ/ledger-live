import type { Account, Operation } from "@ledgerhq/types-live";
import { log } from "@ledgerhq/logs";
import {
  getSponsoredCoinApi,
  type PendingDebit,
  type RentPaymentState,
  type SponsoredCoinApi,
  type SponsoredTransferBlock,
  type SponsoredTransferCheck,
  type SponsoredTransferToCheck,
} from "./sponsored";
import { getRent, readRent } from "./sponsoredRents";
import type { GenericTransactionRaw } from "./types";
import { getPendingNativeSpent, getPendingTokenSpent } from "./utils";
import { within } from "./within";

/** The user waits for the last check with the device in hand, or with the transfer signed. */
export const TRANSFER_CHECK_TIMEOUT_MS = 30_000;
/** Left for the check to decide on the balances it could read. */
const TRANSFER_CHECK_MARGIN_MS = 2_000;

/** The transfer wasn't given to the device: the rent is paid, yet it can't go through as approved. */
export class SponsoredTransferBlockedError extends Error {
  override name = "SponsoredTransferBlockedError";
  readonly reason: SponsoredTransferBlock;
  constructor(reason: SponsoredTransferBlock) {
    super(`The sponsored transfer can't be sent now: ${reason}`);
    this.reason = reason;
  }
}

/** An earlier transfer of this rent may have gone through, so another one could pay twice. */
export class SponsoredTransferUnresolvedError extends Error {
  override name = "SponsoredTransferUnresolvedError";
  constructor() {
    super("The last sponsored transfer may have gone through");
  }
}

/** Nothing was given to the device, so signing again can't help: the sponsored flow takes over. */
export function isSponsoredTransferWithheld(error: unknown): boolean {
  return (
    error instanceof SponsoredTransferBlockedError ||
    error instanceof SponsoredTransferUnresolvedError
  );
}

const bigintOf = (amount: { toFixed: () => string }): bigint => BigInt(amount.toFixed());

/** What the account's other pending operations take, each with the id it can be looked up by. */
function otherPendingDebits(
  account: Account,
  tokenAddress: string,
  ownTxIds: ReadonlySet<string>,
): PendingDebit[] {
  const token = account.subAccounts?.find(sub => sub.token.contractAddress === tokenAddress);
  const isOther = ({ hash }: Operation) => !ownTxIds.has(hash);
  return [
    ...account.pendingOperations.filter(isOther).map(op => ({
      txId: op.hash || undefined,
      trx: bigintOf(getPendingNativeSpent([op])),
      token: 0n,
    })),
    ...(token?.pendingOperations ?? []).filter(isOther).map(op => ({
      txId: op.hash || undefined,
      trx: 0n,
      token: bigintOf(getPendingTokenSpent([op])),
    })),
  ];
}

/** Whether the transfer this rent was paid for can be sent now. Without `rawDataHex`, before the
 * transfer is crafted, its size is estimated. `answerBy`: when the caller stops waiting. */
export async function checkRentedTransfer(
  seam: SponsoredCoinApi,
  account: Account,
  paymentTxId: string,
  payment: Extract<RentPaymentState, { status: "paid" }>,
  { rawDataHex, answerBy }: Pick<SponsoredTransferToCheck, "rawDataHex" | "answerBy"> = {},
): Promise<SponsoredTransferCheck> {
  const rent = getRent(paymentTxId);
  if (!rent?.transfer) throw new Error("No transfer was approved for this rent");
  const { approval, ...transfer } = rent.transfer;
  const { blockHeight, blockTime, fee } = payment;
  const ownTxIds = new Set([paymentTxId, rent.signedTransfer?.txId ?? paymentTxId]);
  return seam.checkSponsoredTransfer({
    ...transfer,
    ...(rawDataHex === undefined ? {} : { rawDataHex }),
    ...(answerBy === undefined ? {} : { answerBy }),
    approval: { ...approval, payment: { blockHeight, blockTime, fee } },
    otherPending: otherPendingDebits(account, transfer.tokenAddress, ownTxIds),
    orderedAt: rent.rent.terms.orderedAt,
  });
}

/** Last check of the transfer, before it's signed and before each broadcast. Returns what it burns;
 * throws when it can't be sent, or when the chain takes too long to tell. */
export async function admitRentedTransfer(
  seam: SponsoredCoinApi,
  account: Account,
  paymentTxId: string,
  rawDataHex: string,
): Promise<bigint> {
  const answerBy = Date.now() + TRANSFER_CHECK_TIMEOUT_MS - TRANSFER_CHECK_MARGIN_MS;
  const check = async (): Promise<SponsoredTransferCheck | null> => {
    const { payment, delivered } = await readRent(seam, paymentTxId);
    return payment.status === "paid" && delivered
      ? checkRentedTransfer(seam, account, paymentTxId, payment, { rawDataHex, answerBy })
      : null;
  };
  const checked = check().catch(error => {
    log("sponsored-send", "sponsored transfer check failed", { error });
    return null;
  });
  const result = await within(checked, TRANSFER_CHECK_TIMEOUT_MS);
  if (result?.status !== "ready") {
    throw new SponsoredTransferBlockedError(result?.reason ?? "unreadable");
  }
  return result.burn;
}

/** {@link admitRentedTransfer} for a transfer about to be signed. */
export async function admitTransferToSign(
  account: Account,
  kind: string,
  paymentTxId: string,
  rawDataHex: string,
): Promise<bigint> {
  if (getRent(paymentTxId)?.signedTransfer) throw new SponsoredTransferUnresolvedError();
  const seam = await getSponsoredCoinApi(account.currency.id, kind);
  if (!seam) throw new SponsoredTransferBlockedError("unreadable");
  return admitRentedTransfer(seam, account, paymentTxId, rawDataHex);
}

/** Records what a sponsored transfer burns, so a send made before the sync sees it as spent. */
export function withSponsoredBurn(operation: Operation, burn: bigint): Operation {
  if (!operation.transactionRaw) return operation;
  const transactionRaw: GenericTransactionRaw = {
    ...(operation.transactionRaw as GenericTransactionRaw),
    sponsoredBurn: burn.toString(),
  };
  return { ...operation, transactionRaw };
}
