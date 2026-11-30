import { useLedgerSyncBackends, useLedgerSyncServiceStatus } from "@features/platform-ledger-sync";
import { selectKeyRingTreeId } from "@domain/entity-key-ring";
import { useSelector } from "LLD/hooks/redux";
import { walletSelector } from "~/renderer/reducers/wallet";
import { useKeyRingClient } from "./useKeyRingClient";

export function useLedgerSyncInfo() {
  const treeId = useSelector(selectKeyRingTreeId);
  const keyRing = useKeyRingClient();
  const walletState = useSelector(walletSelector);

  const { cloudSyncApiBaseUrl } = useLedgerSyncBackends();
  const statusQuery = useLedgerSyncServiceStatus({ client: keyRing, cloudSyncApiBaseUrl });

  return {
    statusQuery,
    treeId,
    walletState,
  };
}
