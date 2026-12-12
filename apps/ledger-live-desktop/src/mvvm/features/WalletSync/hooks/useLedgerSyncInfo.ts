import { useLedgerSyncServiceStatus } from "@features/platform-ledger-sync";
import { selectKeyRingTreeId } from "@domain/entity-key-ring";
import { useSelector } from "LLD/hooks/redux";
import { walletSelector } from "~/renderer/reducers/wallet";
import { useKeyRingClient } from "./useKeyRingClient";

export function useLedgerSyncInfo() {
  const treeId = useSelector(selectKeyRingTreeId);
  const keyRing = useKeyRingClient();
  const walletState = useSelector(walletSelector);

  const statusQuery = useLedgerSyncServiceStatus({ client: keyRing });

  return {
    statusQuery,
    treeId,
    walletState,
  };
}
