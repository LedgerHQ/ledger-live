import { getWalletApiIdFromAccountId } from "@ledgerhq/live-common/wallet-api/converters";

/** Live app storage that skips onboarding and selects the account. */
export function getPerpsLiveAppStorageEntries(
  accountId: string,
  { featureFlags = {} }: { featureFlags?: Record<string, boolean> } = {},
): Record<string, string> {
  return {
    firstTimeDone: "true",
    globalDisclaimer: JSON.stringify({ hasAccepted: true }),
    hip3Disclaimer: JSON.stringify({ hasAccepted: true }),
    ...(Object.keys(featureFlags).length > 0
      ? { perpsFeatureFlagOverrides: JSON.stringify(featureFlags) }
      : {}),
    currentAccountId: getWalletApiIdFromAccountId(accountId),
  };
}
