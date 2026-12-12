import { useFeature } from "@features/platform-feature-flags";
import getWalletSyncEnvironmentParams from "@ledgerhq/live-common/walletSync/getEnvironmentParams";

/** The Ledger Sync backend URLs of the flag environment, read at each render. */
export function useWalletSyncBackends(): ReturnType<typeof getWalletSyncEnvironmentParams> {
  const featureWalletSync = useFeature("lldWalletSync");
  return getWalletSyncEnvironmentParams(featureWalletSync?.params?.environment);
}
