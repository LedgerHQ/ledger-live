import BigNumber from "bignumber.js";
import type { AccountResourcesUsed } from "../../../bridge/generic-coin-framework/sponsored";
import type { Transaction } from "../../../generated/types";
import type { FeePaymentResources } from "./types";

/** What the Regular fee takes from the account's resources; null when unknown. */
export function regularResourcesOf(
  transaction: Transaction | null | undefined,
): AccountResourcesUsed | null {
  if (!transaction || !("feeParameters" in transaction)) return null;
  const feeParameters: Record<string, unknown> = transaction.feeParameters ?? {};
  const { energyEstimated, energyFromAccount, bandwidthFromAccount } = feeParameters;
  // A failed estimate reports "0" for resources it couldn't read.
  return energyEstimated === true &&
    typeof energyFromAccount === "string" &&
    typeof bandwidthFromAccount === "string"
    ? { energyFromAccount, bandwidthFromAccount }
    : null;
}

export function formatResources(
  { energyFromAccount, bandwidthFromAccount }: AccountResourcesUsed,
  locale?: string,
): FeePaymentResources {
  const format = (amount: string) => new BigNumber(amount).toNumber().toLocaleString(locale);
  return { bandwidth: format(bandwidthFromAccount), energy: format(energyFromAccount) };
}
