import BigNumber from "bignumber.js";
import type { AccountResourcesUsed } from "../../../bridge/generic-coin-framework/sponsored";
import type { FeePaymentResources } from "./types";

export function formatResources(
  { energyFromAccount, bandwidthFromAccount }: AccountResourcesUsed,
  locale?: string,
): FeePaymentResources {
  const format = (amount: string) => new BigNumber(amount).toNumber().toLocaleString(locale);
  return { bandwidth: format(bandwidthFromAccount), energy: format(energyFromAccount) };
}
