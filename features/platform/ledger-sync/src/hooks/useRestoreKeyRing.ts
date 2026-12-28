import { useEffect, useRef } from "react";
import type { KeyRingClient } from "@features/platform-key-ring";
import type { LedgerSyncRestore } from "../types";
import { createRestoreContext, runSharedRestore } from "../internals/restore";
import { useLedgerSyncDispatch, useLedgerSyncStore } from "../internals/store";

/**
 * Reloads the key tree after another instance rotated its key. It never runs on its own: call
 * `refetch`, which retries a failure 3 times and resolves either way. A key tree or a failure that
 * arrives after Ledger Sync was reset, or after the hook was given another client, is dropped. The
 * hook renders nothing of the restore, so a component that restores from an effect is not
 * rendered again by it. One restore runs at a time per store: a `refetch` while one is pending
 * returns its outcome, whichever component asks.
 *
 * @example
 * ```ts
 * const { refetch: restoreKeyRing } = useRestoreKeyRing(client);
 * if (classifyKeyRingError(error) === "outdated") restoreKeyRing();
 * ```
 */
export function useRestoreKeyRing(client: KeyRingClient): LedgerSyncRestore {
  const context = createRestoreContext(useLedgerSyncStore(), useLedgerSyncDispatch());
  const latestClient = useRef(client);
  useEffect(() => {
    latestClient.current = client;
  }, [client]);
  return {
    refetch: () =>
      runSharedRestore(context, client, {
        retry: true,
        isClientReplaced: () => latestClient.current !== client,
      }),
  };
}
