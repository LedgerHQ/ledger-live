import { useFeature } from "@features/platform-feature-flags";
import getWalletSyncEnvironmentParams from "@ledgerhq/live-common/walletSync/getEnvironmentParams";

/** The key ring and Cloud Sync backends of the environment the Ledger Sync flag selects, read at render time. */
export function useLedgerSyncBackends(): Readonly<{
  keyRingApiBaseUrl: string;
  cloudSyncApiBaseUrl: string;
}> {
  const environment = useFeature("llmWalletSync")?.params?.environment;
  const { trustchainApiBaseUrl, cloudSyncApiBaseUrl } = getWalletSyncEnvironmentParams(environment);
  return { keyRingApiBaseUrl: trustchainApiBaseUrl, cloudSyncApiBaseUrl };
}
