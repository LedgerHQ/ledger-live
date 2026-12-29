import type { AnyAccountId } from "@ledgerhq/types-live";
import { useEffect } from "react";
import { useBridgeSync } from "./context";
export const SyncOneAccountOnMount = ({
  priority,
  accountId,
  reason = "one-account",
}: {
  accountId: AnyAccountId;
  priority: number;
  reason?: string;
}): null => {
  const sync = useBridgeSync();
  useEffect(() => {
    sync({
      type: "SYNC_ONE_ACCOUNT",
      priority,
      accountId,
      reason,
    });
  }, [sync, priority, accountId, reason]);
  return null;
};
