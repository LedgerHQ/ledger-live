import type { Logger } from "@ledgerhq/coin-module-framework/config";
import BigNumber from "bignumber.js";
import type { TronCoinConfig } from "../config";
import { getEnergyStakeTotals, getLastBlock, type ChainState } from "../network";
import { decode58Check } from "../network/format";
import { tradeInfo } from "../network/tronify";
import type { TradeInfoData } from "../network/tronify/types";
import { decodeTrc20TransferLog } from "../network/utils";
import { SUN_PER_TRX, TRONIFY_PAY_ASSET, type RentPayCoin } from "./constants";
import {
  normalizeTxId,
  readIncludedTransaction,
  type IncludedTransaction,
} from "./includedTransaction";

/** Energy per staked TRX moves with the network's total stake between an order and its delivery. */
const ENERGY_TOLERANCE = 0.01;

/** Tronify forgets an order after 8 days. */
const ORDER_LIFETIME_MS = 8 * 24 * 60 * 60 * 1000;

const CLOSED_ORDER_STATUSES = new Set(["complete", "refund_complete"]);

/** What the chain is compared with to tell an order's delivery, fixed before its payment is signed. */
export type RentDeliveryTerms = {
  /** The chain's head before the order existed. `time` is the chain's, not the device's. */
  orderedAt: { height: number; time: number };
  /** All the energy the order delivers: paid in USDT, that includes what the payment itself uses. */
  expectedEnergy: bigint;
  rentalSeconds: number;
  /** `payee` is a TRON hex address, `amount` is in base units of `payCoin`. */
  payment: { payCoin: RentPayCoin; payee: string; amount: bigint };
};

export type RentToDeliver = {
  orderId: string;
  payerAddress: string;
  receiverAddress: string;
  paymentTxId: string;
  terms: RentDeliveryTerms;
};

/** `fee` is what the payment burned, in sun. `failed` is final; `unknown` covers everything else. */
export type RentPaymentState =
  | { status: "paid"; blockHeight: number; blockTime: number; fee: bigint }
  | { status: "failed" }
  | { status: "unknown" };

export type RentDeliveryState = {
  payment: RentPaymentState;
  delivered: boolean;
  /** The delegations that prove `delivered`; empty while it's false. */
  delegationIds: string[];
};

function movedOrderedUsdt({ info }: IncludedTransaction, rent: RentToDeliver): boolean {
  if (info.receipt?.result !== "SUCCESS") return false;
  const { payee, amount } = rent.terms.payment;
  const payer = decode58Check(rent.payerAddress);
  const usdt = decode58Check(TRONIFY_PAY_ASSET.assetReference);
  return (info.log ?? []).some(log => {
    const transfer = decodeTrc20TransferLog(log);
    return (
      transfer?.contractAddress === usdt &&
      transfer.from === payer &&
      transfer.to === payee &&
      transfer.amount.isEqualTo(amount.toString())
    );
  });
}

function movedOrderedTrx({ transaction }: IncludedTransaction, rent: RentToDeliver): boolean {
  const [contract, ...others] = transaction.raw_data.contract;
  if (contract?.type !== "TransferContract" || others.length > 0) return false;
  const { payee, amount } = rent.terms.payment;
  const { owner_address, to_address, amount: moved } = contract.parameter.value;
  return (
    owner_address === decode58Check(rent.payerAddress) &&
    to_address === payee &&
    moved !== undefined &&
    BigInt(moved) === amount
  );
}

async function readPaymentAt(
  logger: Logger,
  config: TronCoinConfig,
  rent: RentToDeliver,
  state: ChainState,
): Promise<RentPaymentState> {
  const txId = normalizeTxId(rent.paymentTxId);
  const payment = txId && (await readIncludedTransaction(logger, config, txId, state));
  if (!payment || payment.contractRet === undefined) return { status: "unknown" };
  if (payment.contractRet !== "SUCCESS") return { status: "failed" };
  const movedOrdered = rent.terms.payment.payCoin === "USDT" ? movedOrderedUsdt : movedOrderedTrx;
  if (!movedOrdered(payment, rent)) return { status: "unknown" };
  const { blockHeight, blockTime, info } = payment;
  return { status: "paid", blockHeight, blockTime, fee: BigInt(info.fee ?? 0) };
}

/** What became of a rent payment. It's `failed` only once finalized: a reverted head block could
 * still carry it to success. */
export async function readRentPayment(
  logger: Logger,
  config: TronCoinConfig,
  rent: RentToDeliver,
): Promise<RentPaymentState> {
  const atHead = await readPaymentAt(logger, config, rent, "head");
  return atHead.status === "failed" ? readPaymentAt(logger, config, rent, "finalized") : atHead;
}

/** The sun staked by a delegation made for this order, or null when it isn't one. */
async function readDelegatedSun(
  logger: Logger,
  config: TronCoinConfig,
  txId: string,
  rent: RentToDeliver,
): Promise<BigNumber | null> {
  const delegation = await readIncludedTransaction(logger, config, txId, "head");
  if (delegation?.contractRet !== "SUCCESS") return null;
  if (delegation.blockHeight < rent.terms.orderedAt.height) return null;
  const [contract, ...others] = delegation.transaction.raw_data.contract;
  if (contract?.type !== "DelegateResourceContract" || others.length > 0) return null;
  const { resource, receiver_address, balance } = contract.parameter.value;
  if (resource !== "ENERGY") return null;
  if (receiver_address !== decode58Check(rent.receiverAddress)) return null;
  const sun = new BigNumber(balance ?? 0);
  return sun.isGreaterThan(0) ? sun : null;
}

/** The order as Tronify tells it; undefined as well while Tronify can't be read. */
async function readOrder(
  logger: Logger,
  config: TronCoinConfig,
  { orderId }: RentToDeliver,
): Promise<TradeInfoData | undefined> {
  try {
    return await tradeInfo(logger, config, { orderId });
  } catch (error) {
    logger("tron/energyRent", "rent order unreadable", { orderId, error });
    return undefined;
  }
}

function energyOrdered(rent: RentToDeliver, order: TradeInfoData): BigNumber {
  const expected = new BigNumber(rent.terms.expectedEnergy.toString());
  const { pledgeNum } = order;
  return typeof pledgeNum === "number" && Number.isSafeInteger(pledgeNum)
    ? BigNumber.maximum(expected, pledgeNum)
    : expected;
}

/**
 * Whether this order's energy arrived: energy on the account alone can come from any other order.
 *
 * `claimedElsewhere` are delegations that already proved another payment's delivery. `proven` are
 * the ones that proved this one earlier: they are read from the chain again, without Tronify.
 */
export async function readRentDelivery(
  logger: Logger,
  config: TronCoinConfig,
  rent: RentToDeliver,
  {
    claimedElsewhere = [],
    proven = [],
  }: { claimedElsewhere?: readonly string[]; proven?: readonly string[] } = {},
): Promise<RentDeliveryState> {
  const payment = await readRentPayment(logger, config, rent);
  const undelivered = { payment, delivered: false, delegationIds: [] };
  if (payment.status !== "paid") return undelivered;

  if (proven.length > 0) {
    const delegations = await Promise.all(
      proven.map(txId => readDelegatedSun(logger, config, txId, rent)),
    );
    return delegations.every(sun => sun !== null)
      ? { payment, delivered: true, delegationIds: [...proven] }
      : undelivered;
  }

  const order = await readOrder(logger, config, rent);
  if (!order) return undelivered;
  const claimed = new Set(claimedElsewhere);
  const listedIds = new Set(
    (order.pledgeTxIds ?? []).map(({ pledgeHash }) => normalizeTxId(pledgeHash)),
  );
  const candidates = [...listedIds].filter(
    (txId): txId is string => txId !== null && !claimed.has(txId),
  );
  if (candidates.length === 0) return undelivered;

  const [totals, ...delegations] = await Promise.all([
    getEnergyStakeTotals(logger, config, rent.receiverAddress),
    ...candidates.map(async txId => ({
      txId,
      sun: await readDelegatedSun(logger, config, txId, rent),
    })),
  ]);
  if (!totals) return undelivered;

  const valid = delegations.flatMap(({ txId, sun }) => (sun ? [{ txId, sun }] : []));
  const delegatedSun = valid.reduce((sum, { sun }) => sum.plus(sun), new BigNumber(0));
  const energy = delegatedSun
    .dividedBy(SUN_PER_TRX)
    .multipliedBy(totals.limit)
    .dividedBy(totals.weight);
  const needed = energyOrdered(rent, order).multipliedBy(1 - ENERGY_TOLERANCE);
  return energy.isGreaterThanOrEqualTo(needed)
    ? { payment, delivered: true, delegationIds: valid.map(({ txId }) => txId) }
    : undelivered;
}

/**
 * Whether the account may rent again without risking to pay twice for the same energy. It reads
 * finalized data only. `deliveredBefore`: this rent's delivery was proven at any earlier time.
 */
export async function isRentSettled(
  logger: Logger,
  config: TronCoinConfig,
  rent: RentToDeliver,
  deliveredBefore: boolean,
): Promise<boolean> {
  const payment = await readPaymentAt(logger, config, rent, "finalized");
  if (payment.status === "failed") return true;
  if (payment.status !== "paid") return false;
  if (deliveredBefore) return true;

  const order = await readOrder(logger, config, rent);
  if (order?.orderStatus !== undefined && CLOSED_ORDER_STATUSES.has(order.orderStatus)) return true;

  const { time } = await getLastBlock(logger, config, "finalized");
  const lifetime = Math.max(ORDER_LIFETIME_MS, rent.terms.rentalSeconds * 1000);
  return time !== undefined && time.getTime() >= payment.blockTime + lifetime;
}
