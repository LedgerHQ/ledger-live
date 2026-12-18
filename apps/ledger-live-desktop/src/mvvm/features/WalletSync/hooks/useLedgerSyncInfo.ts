import { useLedgerSyncServiceStatus } from "@features/platform-ledger-sync";
import { selectKeyRingTreeId } from "@domain/entity-key-ring";
import { useSelector } from "LLD/hooks/redux";
import { walletSelector } from "~/renderer/reducers/wallet";
import { useKeyRingClient } from "./useKeyRingClient";
import { useWalletSyncBackends } from "./useWalletSyncBackends";

export function useLedgerSyncInfo() {
  const treeId = useSelector(selectKeyRingTreeId);
  const keyRing = useKeyRingClient();
  const walletState = useSelector(walletSelector);

  const { cloudSyncApiBaseUrl } = useWalletSyncBackends();
  const statusQuery = useLedgerSyncServiceStatus({
    client: keyRing,
    cloudSyncApiBaseUrl,
    enabled: true,
  });

  return {
    statusQuery,
    treeId,
    walletState,
  };
}
