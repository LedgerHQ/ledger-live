import type { Logger } from "@ledgerhq/coin-module-framework/config";
import { delay } from "@ledgerhq/coin-module-framework/promises";
import BigNumber from "bignumber.js";
import type { TronCoinConfig } from "../config";
import {
  fetchTronAccountNativeTxsPage,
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

/** Transfers read to find the top-up: it lands around the payment, a few blocks after the order. */
const TOP_UP_SEARCH_LIMIT = 50;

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
  /** When the rent was ordered, in ms since epoch: its top-up can only arrive after. */
  orderedAt: number;
  /** When the caller stops waiting, in ms since epoch. */
  answerBy?: number;
};

/** `burn` is the TRX the transfer takes, in sun. `unreadable`: the chain didn't give its cost. */
export type SponsoredTransferCheck =
  | { status: "ready"; burn: bigint }
  | { status: "blocked"; reason: "energy" | "fee" | "trx" | "token" | "unreadable" };

const max = (a: bigint, b: bigint): bigint => (a > b ? a : b);
const min = (a: bigint, b: bigint): bigint => (a < b ? a : b);

/** Whether the transfer's burn stays within what Review showed for both transactions. What the
 * payment cost above its share is already spent, so it never counts against the transfer. Only
 * the top-up that arrived, in sun, pays a burn: the rest of it came from the user's own TRX. */
export function isBurnApproved(
  burn: bigint,
  approval: SponsoredTransferApproval,
  topUpArrived: bigint,
): boolean {
  const { payCoin, rentApproved, rentPaid, networkFees, topUp, payment } = approval;
  if (payCoin === "TRX") {
    const unspent =
      max(0n, networkFees.rentPayment - payment.fee) + max(0n, rentApproved - rentPaid);
    return burn <= networkFees.transfer + unspent;
  }
  const arrived = min(topUpArrived, topUp.total);
  const paidByTopUp = min(payment.fee, min(topUp.forPayment, arrived));
  const paymentBurn = payment.fee - paidByTopUp;
  const topUpLeft = arrived - paidByTopUp;
  const transferBurn = max(0n, burn - topUpLeft);
  return transferBurn <= networkFees.transfer + max(0n, networkFees.rentPayment - paymentBurn);
}

/** The TRX that reached the sender since the order. Tronify names no transaction for its top-up,
 * so any transfer in counts: isBurnApproved caps it at the top-up's total. */
async function readTopUpArrived(
  logger: Logger,
  config: TronCoinConfig,
  { sender, orderedAt }: SponsoredTransferToCheck,
): Promise<bigint> {
  const { txs } = await fetchTronAccountNativeTxsPage(logger, config, sender, {
    limit: TOP_UP_SEARCH_LIMIT,
    minTimestamp: orderedAt,
    order: "asc",
  });
  return txs
    .filter(tx => tx.type === "TransferContract" && tx.to === sender && !tx.hasFailed)
    .reduce((sum, tx) => sum + BigInt(tx.value?.toFixed() ?? "0"), 0n);
}

/** Reads the arrived top-up only when the burn needs it. Undefined when it can't be read. */
async function isTransferBurnApproved(
  logger: Logger,
  config: TronCoinConfig,
  burn: bigint,
  transfer: SponsoredTransferToCheck,
): Promise<boolean | undefined> {
  const { approval } = transfer;
  if (isBurnApproved(burn, approval, 0n)) return true;
  if (approval.payCoin === "TRX" || approval.topUp.total === 0n) return false;
  const arrived = await readTopUpArrived(logger, config, transfer).catch(error => {
    logger("tron/transferPreflight", "top-up unreadable", { error });
    return undefined;
  });
  return arrived === undefined ? undefined : isBurnApproved(burn, approval, arrived);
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

/** What `read` gives in time; undefined when it fails or takes longer. */
async function readBy<T>(deadline: number, read: () => Promise<T>): Promise<T | undefined> {
  const timeLeft = deadline - Date.now();
  if (timeLeft <= 0) return undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<undefined>(resolve => {
    timer = setTimeout(() => resolve(undefined), timeLeft);
  });
  return Promise.race([read().catch(() => undefined), timeout]).finally(() => clearTimeout(timer));
}

/** Waits for a balance that includes the payment, then decides on the last one it could read. */
async function coversTransfer(
  { read, needed, paid, provenFrom }: BalanceCheck,
  answerBy: number,
): Promise<boolean> {
  let latest = await read();
  const deadline = Math.min(Date.now() + BALANCE_PROOF_TIMEOUT_MS, answerBy);
  const covers = (amount: bigint) => latest.balance.isGreaterThanOrEqualTo(amount.toString());
  if (covers(needed + paid)) return true;

  let provenSince: number | undefined;
  const proof = provenFrom()
    .then(since => {
      provenSince = since;
    })
    .catch(() => undefined);
  const includesPayment = () =>
    latest.asOf !== undefined && provenSince !== undefined && latest.asOf >= provenSince;

  await readBy(Math.min(deadline, Date.now() + BALANCE_PROOF_INTERVAL_MS), () => proof);
  while (!includesPayment() && Date.now() < deadline) {
    await delay(Math.min(BALANCE_PROOF_INTERVAL_MS, deadline - Date.now()));
    latest = (await readBy(deadline, read)) ?? latest;
    if (covers(needed + paid)) return true;
  }
  return covers(needed);
}

/** Last check of a sponsored transfer before the device signs it: the rented energy is there, its
 * burn is within the approved fee, and both balances cover it. */
export async function checkSponsoredTransfer(
  logger: Logger,
  config: TronCoinConfig,
  transfer: SponsoredTransferToCheck,
): Promise<SponsoredTransferCheck> {
  const { sender, recipient, tokenAddress, amount, rawDataHex, approval } = transfer;
  const { answerBy = Infinity } = transfer;
  if (rawDataHex !== undefined && !isApprovedTransfer(rawDataHex, transfer)) {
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

  const size = rawDataHex === undefined ? TRC20_TRANSFER_SIZE : signedTxBandwidth(rawDataHex);
  const [covered] = coveredByBandwidth([size], networkInfo);
  const burn = covered ? 0n : BigInt(size) * BigInt(bandwidthPrice);
  const burnApproved = await isTransferBurnApproved(logger, config, burn, transfer);
  if (burnApproved === undefined) return { status: "blocked", reason: "unreadable" };
  if (!burnApproved) return { status: "blocked", reason: "fee" };

  const { payCoin, rentPaid, payment } = approval;
  const rentTakesToken = payCoin === "USDT" && tokenAddress === TRONIFY_PAY_ASSET.assetReference;
  const [trxCovers, tokenCovers] = await Promise.all([
    coversTransfer(
      {
        read: () => getDatedTrxBalance(logger, config, sender),
        needed: burn + otherPending.trx,
        paid: payment.fee + (payCoin === "TRX" ? rentPaid : 0n),
        provenFrom: async () =>
          (await findBlock(logger, config, payment.blockHeight - 1))?.time?.getTime(),
      },
      answerBy,
    ),
    coversTransfer(
      {
        read: () => getDatedTrc20Balance(logger, config, sender, tokenAddress),
        needed: amount + otherPending.token,
        paid: rentTakesToken ? rentPaid : 0n,
        provenFrom: async () => payment.blockTime,
      },
      answerBy,
    ),
  ]);
  if (!trxCovers) return { status: "blocked", reason: "trx" };
  if (!tokenCovers) return { status: "blocked", reason: "token" };
  if (energyNeeded === undefined) return { status: "blocked", reason: "unreadable" };
  return { status: "ready", burn };
}
