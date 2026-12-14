import type { ReceiveFamilyConfig } from "../types";

export const DEFAULT_RECEIVE_FAMILY_CONFIG: ReceiveFamilyConfig = {
  isSupported: true,
  notices: [],
};

type ResolveReceiveFamilyConfigParams = Readonly<{
  /** The id of the main account's currency. */
  currencyId: string;
  familyConfig?: Partial<ReceiveFamilyConfig>;
  /** `params.excludedCurrencyIds` of the `newReceiveFlow` feature flag. */
  excludedCurrencyIds: readonly string[];
}>;

export function resolveReceiveFamilyConfig({
  currencyId,
  familyConfig,
  excludedCurrencyIds,
}: ResolveReceiveFamilyConfigParams): ReceiveFamilyConfig {
  const config = { ...DEFAULT_RECEIVE_FAMILY_CONFIG, ...familyConfig };
  const isExcludedFromRollout = excludedCurrencyIds.includes(currencyId);
  return isExcludedFromRollout ? { ...config, isSupported: false } : config;
}
