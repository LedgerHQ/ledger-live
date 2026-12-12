import {
  useLedgerSyncServiceStatus,
  type LedgerSyncServiceStatus,
} from "@features/platform-ledger-sync";
import { useFeature } from "@features/platform-feature-flags";
import { useKeyRingClient } from "./useKeyRingClient";
import { useLedgerSyncBackends } from "./useLedgerSyncBackends";

export function useLedgerSyncStatus(): LedgerSyncServiceStatus {
  const featureWalletSync = useFeature("llmWalletSync");
  const client = useKeyRingClient();
  const { cloudSyncApiBaseUrl } = useLedgerSyncBackends();

  return useLedgerSyncServiceStatus({
    client,
    cloudSyncApiBaseUrl,
    enabled: featureWalletSync?.enabled === true,
  });
}
