import BigNumber from "bignumber.js";
import type { FeeEstimation } from "@ledgerhq/coin-module-framework/api/types";
import { log } from "@ledgerhq/logs";

/** The bitcoin send flow's fee data: one rate per speed and the network's relay floor. */
export type UtxoNetworkInfo = {
  family: "bitcoin";
  feeItems: {
    items: { key: string; speed: string; feePerByte: BigNumber }[];
    defaultFeePerByte: BigNumber;
  };
  relayFeePerByte: BigNumber;
};

const SPEEDS = ["fast", "medium", "slow"] as const;
type Speed = (typeof SPEEDS)[number];

/** A rate the estimate carries in its parameters, as a BigNumber. */
export function rateOf(estimation: FeeEstimation | undefined, key: string): BigNumber | undefined {
  const value = estimation?.parameters?.[key];
  if (typeof value !== "bigint" && typeof value !== "number" && typeof value !== "string") {
    return undefined;
  }
  const rate = new BigNumber(value.toString());
  return rate.isFinite() ? rate : undefined;
}

/**
 * The rate of each speed, from the account module's estimate under that speed: the one already
 * made for the transaction's speed is reused. Undefined when an estimate fails or has no rate.
 */
export async function utxoNetworkInfoOf(
  estimateAt: (speed: Speed) => Promise<FeeEstimation>,
  current: { speed: string | null | undefined; estimation: FeeEstimation | undefined },
): Promise<UtxoNetworkInfo | undefined> {
  try {
    const estimations = await Promise.all(
      SPEEDS.map(speed =>
        speed === (current.speed ?? "medium") && rateOf(current.estimation, "feePerByte")
          ? Promise.resolve(current.estimation as FeeEstimation)
          : estimateAt(speed),
      ),
    );
    const rates = estimations.map(estimation => rateOf(estimation, "feePerByte"));
    const relayFeePerByte = rateOf(estimations[1], "relayFeePerByte");
    if (relayFeePerByte === undefined || rates.some(rate => rate === undefined)) return undefined;
    const items = SPEEDS.map((speed, index) => ({
      key: String(index),
      speed,
      feePerByte: rates[index] as BigNumber,
    }));
    return {
      family: "bitcoin",
      feeItems: { items, defaultFeePerByte: items[1].feePerByte },
      relayFeePerByte,
    };
  } catch (error) {
    log("generic-coin-framework", "fee rates by speed failed", { error: String(error) });
    return undefined;
  }
}

function sameRate(a: BigNumber | undefined, b: BigNumber | undefined): boolean {
  return a === undefined || b === undefined ? a === b : a.isEqualTo(b);
}

export function sameUtxoNetworkInfo(a: unknown, b: UtxoNetworkInfo | undefined): boolean {
  if (b === undefined) return a === undefined || a === null;
  const info = a as Partial<UtxoNetworkInfo> | null | undefined;
  if (info?.family !== "bitcoin" || !sameRate(info.relayFeePerByte, b.relayFeePerByte)) {
    return false;
  }
  const items = info.feeItems?.items ?? [];
  return (
    items.length === b.feeItems.items.length &&
    b.feeItems.items.every(
      (item, index) =>
        items[index]?.speed === item.speed && sameRate(items[index]?.feePerByte, item.feePerByte),
    )
  );
}
