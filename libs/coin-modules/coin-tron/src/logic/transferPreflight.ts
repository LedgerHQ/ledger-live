import type { Logger } from "@ledgerhq/coin-module-framework/config";
import { delay } from "@ledgerhq/coin-module-framework/promises";
import BigNumber from "bignumber.js";
import type { TronCoinConfig } from "../config";
import {
  findBlock,
  getCurrentBandwidthPrice,
  getDatedTrc20Balance,
  getDatedTrxBalance,
  getTronAccountNetwork,
  type DatedBalance,
} from "../network";
import { decode58Check } from "../network/format";
import { abiDecodeTrc20Transfer } from "../network/utils";
import { TRONIFY_PAY_ASSET, type RentPayCoin } from "./constants";
import {
  coveredByBandwidth,
  energyAvailable,
  type RentNetworkFees,
  type RentTopUp,
} from "./estimateFees";
import { normalizeTxId, readIncludedTransaction } from "./includedTransaction";
import { simulateTransferEnergy } from "./transferEnergy";
import { decodeRawData, signedTxBandwidth } from "./utils";

/** How long a balance may take to show the rent payment before it's used as read. */
const BALANCE_PROOF_TIMEOUT_MS = 15_000;
const BALANCE_PROOF_INTERVAL_MS = 3_000;

/** Bandwidth a TRC-20 transfer is taken to use until its bytes exist. */
const TRC20_TRANSFER_SIZE = 350;

/** What the user approved on Review for the two transactions, against what the first one cost.
 * Amounts in sun, except the rents, in base units of `payCoin`. */
export type SponsoredTransferApproval = {
  payCoin: RentPayCoin;
  rentApproved: bigint;
  rentPaid: bigint;
  networkFees: RentNetworkFees;
  topUp: RentTopUp;
  payment: { blockHeight: number; blockTime: number; fee: bigint };
};

/** What a pending operation takes from each balance, until a block includes it. */
export type PendingDebit = { txId: string | undefined; trx: bigint; token: bigint };

export type SponsoredTransferToCheck = {
  sender: string;
  recipient: string;
  tokenAddress: string;
  amount: bigint;
  /** The crafted transfer, once it exists. */
  rawDataHex?: string;
  approval: SponsoredTransferApproval;
  /** The account's pending operations, but the rent payment and this transfer. */
  otherPending: PendingDebit[];
};

/** `burn` is the TRX the transfer takes, in sun. `unreadable`: the chain didn't give its cost. */
export type SponsoredTransferCheck =
  | { status: "ready"; burn: bigint }
  | { status: "blocked"; reason: "energy" | "fee" | "trx" | "token" | "unreadable" };

const max = (a: bigint, b: bigint): bigint => (a > b ? a : b);
const min = (a: bigint, b: bigint): bigint => (a < b ? a : b);

/** Whether the transfer's burn stays within what Review showed for both transactions. What the
 * payment cost above its share is already spent, so it never counts against the transfer. */
export function isBurnApproved(burn: bigint, approval: SponsoredTransferApproval): boolean {
  const { payCoin, rentApproved, rentPaid, networkFees, topUp, payment } = approval;
  if (payCoin === "TRX") {
    const unspent =
      max(0n, networkFees.rentPayment - payment.fee) + max(0n, rentApproved - rentPaid);
    return burn <= networkFees.transfer + unspent;
  }
  const paymentBurn = max(0n, payment.fee - topUp.forPayment);
  const topUpLeft = max(0n, topUp.total - min(payment.fee, topUp.forPayment));
  const transferBurn = max(0n, burn - topUpLeft);
  return transferBurn <= networkFees.transfer + max(0n, networkFees.rentPayment - paymentBurn);
}

function isApprovedTransfer(
  rawDataHex: string,
  { sender, recipient, tokenAddress, amount }: SponsoredTransferToCheck,
): boolean {
  const [contract, ...others] = decodeRawData(rawDataHex).contract;
  if (contract?.type !== "TriggerSmartContract" || others.length > 0) return false;
  const { owner_address, contract_address, data } = contract.parameter.value;
  const transfer = abiDecodeTrc20Transfer(data);
  return (
    owner_address === decode58Check(sender) &&
    contract_address === decode58Check(tokenAddress) &&
    transfer?.to === decode58Check(recipient) &&
    transfer.amount.isEqualTo(amount.toString())
  );
}

/** An operation that can't be looked up counts as pending. */
async function sumPendingDebits(
  logger: Logger,
  config: TronCoinConfig,
  debits: PendingDebit[],
): Promise<{ trx: bigint; token: bigint }> {
  const counted = await Promise.all(
    debits.map(async debit => {
      const txId = normalizeTxId(debit.txId);
      const included =
        txId && (await readIncludedTransaction(logger, config, txId, "head").catch(() => null));
      return included ? { trx: 0n, token: 0n } : debit;
    }),
  );
  return {
    trx: counted.reduce((sum, { trx }) => sum + trx, 0n),
    token: counted.reduce((sum, { token }) => sum + token, 0n),
  };
}

type BalanceCheck = {
  read: () => Promise<DatedBalance>;
  needed: bigint;
  /** What the rent payment took from this balance. */
  paid: bigint;
  /** The earliest `asOf` of a balance that includes the payment. */
  provenFrom: () => Promise<number | undefined>;
};

async function coversTransfer({ read, needed, paid, provenFrom }: BalanceCheck): Promise<boolean> {
  const deadline = Date.now() + BALANCE_PROOF_TIMEOUT_MS;
  let provenAt: Promise<number | undefined> | undefined;
  for (;;) {
    const { balance, asOf } = await read();
    if (balance.isGreaterThanOrEqualTo((needed + paid).toString())) return true;
    provenAt ??= provenFrom().catch(() => undefined);
    const provenSince = await provenAt;
    const includesPayment = asOf !== undefined && provenSince !== undefined && asOf >= provenSince;
    if (includesPayment || Date.now() >= deadline) {
      return balance.isGreaterThanOrEqualTo(needed.toString());
    }
    await delay(BALANCE_PROOF_INTERVAL_MS);
  }
}

/** Last check of a sponsored transfer before the device signs it: the rented energy is there, its
 * burn is within the approved fee, and both balances cover it. */
export async function checkSponsoredTransfer(
  logger: Logger,
  config: TronCoinConfig,
  transfer: SponsoredTransferToCheck,
): Promise<SponsoredTransferCheck> {
  const { sender, recipient, tokenAddress, amount, rawDataHex, approval } = transfer;
  if (rawDataHex && !isApprovedTransfer(rawDataHex, transfer)) {
    throw new Error("tron: the crafted transfer isn't the approved one");
  }
  const [networkInfo, bandwidthPrice, otherPending, energyNeeded] = await Promise.all([
    getTronAccountNetwork(logger, config, sender),
    getCurrentBandwidthPrice(logger, config),
    sumPendingDebits(logger, config, transfer.otherPending),
    simulateTransferEnergy(logger, config, {
      owner: decode58Check(sender),
      contract: decode58Check(tokenAddress),
      recipient: decode58Check(recipient),
      amount: new BigNumber(amount.toString()),
      // A token balance that is too low fails it too: the balance check below tells them apart.
    }).catch(() => undefined),
  ]);
  if (energyNeeded !== undefined && energyAvailable(networkInfo).isLessThan(energyNeeded)) {
    return { status: "blocked", reason: "energy" };
  }
  if (bandwidthPrice === undefined) return { status: "blocked", reason: "unreadable" };

  const size = rawDataHex ? signedTxBandwidth(rawDataHex) : TRC20_TRANSFER_SIZE;
  const [covered] = coveredByBandwidth([size], networkInfo);
  const burn = covered ? 0n : BigInt(size) * BigInt(bandwidthPrice);
  if (!isBurnApproved(burn, approval)) return { status: "blocked", reason: "fee" };

  const { payCoin, rentPaid, payment } = approval;
  const rentTakesToken = payCoin === "USDT" && tokenAddress === TRONIFY_PAY_ASSET.assetReference;
  const [trxCovers, tokenCovers] = await Promise.all([
    coversTransfer({
      read: () => getDatedTrxBalance(logger, config, sender),
      needed: burn + otherPending.trx,
      paid: payment.fee + (payCoin === "TRX" ? rentPaid : 0n),
      provenFrom: async () =>
        (await findBlock(logger, config, payment.blockHeight - 1))?.time?.getTime(),
    }),
    coversTransfer({
      read: () => getDatedTrc20Balance(logger, config, sender, tokenAddress),
      needed: amount + otherPending.token,
      paid: rentTakesToken ? rentPaid : 0n,
      provenFrom: async () => payment.blockTime,
    }),
  ]);
  if (!trxCovers) return { status: "blocked", reason: "trx" };
  if (!tokenCovers) return { status: "blocked", reason: "token" };
  if (energyNeeded === undefined) return { status: "blocked", reason: "unreadable" };
  return { status: "ready", burn };
}
