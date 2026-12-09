import { useCallback, useEffect, useRef, useState } from "react";
import { useAccountSyncState } from "@ledgerhq/live-common/bridge/react/index";
import type { Account } from "@ledgerhq/types-live";
import { STAKE_POSITION_SYNC_WAIT_MS } from "@features/flow-stake-position";

type SyncError = Error | null | undefined;

type Reconciliation = Readonly<{ lastSyncTime: number; error: SyncError }>;

/**
 * A broadcast the network refused, or did not confirm in time, can still have landed. The account
 * is synced to find out, but the bridge may queue that sync behind other accounts, so it is not
 * pending yet when the user can ask for another exit. The wait starts when the broadcast fails,
 * and ends once the account syncs again, the sync fails, or the shared wait is over, as the wait
 * for the sync of an opening sheet does.
 */
export function useExitReconciliation(account: Account): {
  isReconciling: boolean;
  startReconciliation: () => void;
} {
  const { error } = useAccountSyncState({ accountId: account.id });
  const lastSyncTime = account.lastSyncDate.getTime();
  const [reconciliation, setReconciliation] = useState<Reconciliation | null>(null);
  const [hasTimedOut, setHasTimedOut] = useState(false);
  // Read when the broadcast fails, possibly long after the callback was handed over.
  const latest = useRef<Reconciliation>({ lastSyncTime, error });
  useEffect(() => {
    latest.current = { lastSyncTime, error };
  }, [lastSyncTime, error]);

  const startReconciliation = useCallback(() => {
    setHasTimedOut(false);
    setReconciliation(latest.current);
  }, []);

  useEffect(() => {
    if (!reconciliation) return;
    const timer = setTimeout(() => setHasTimedOut(true), STAKE_POSITION_SYNC_WAIT_MS);
    return () => clearTimeout(timer);
  }, [reconciliation]);

  const hasSynced = reconciliation !== null && lastSyncTime > reconciliation.lastSyncTime;
  const hasFailed = reconciliation !== null && Boolean(error) && error !== reconciliation.error;
  return {
    isReconciling: reconciliation !== null && !hasSynced && !hasFailed && !hasTimedOut,
    startReconciliation,
  };
}
