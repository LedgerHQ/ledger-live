import { commitKeyRingTree, type KeyRingClient } from "@features/platform-key-ring";
import type { LedgerSyncRestore } from "../types";
import { ledgerSyncEndpoints } from "../internals/api";
import { useLedgerSyncDispatch } from "../internals/store";

/**
 * Reloads the key tree after another instance rotated its key. It never runs on its own: call
 * `refetch`, which retries a failure 3 times and resolves either way. The hook renders nothing
 * of the restore, so a component that restores from an effect is not rendered again by it.
 *
 * @example
 * ```ts
 * const { refetch: restoreKeyRing } = useRestoreKeyRing(client);
 * if (classifyKeyRingError(error) === "outdated") restoreKeyRing();
 * ```
 */
export function useRestoreKeyRing(client: KeyRingClient): LedgerSyncRestore {
  const dispatch = useLedgerSyncDispatch();

  async function refetch() {
    // Untracked: no request state in the store, so no render of the caller per restore.
    const result = await dispatch(
      ledgerSyncEndpoints.endpoints.restoreKeyRing.initiate(client, { track: false }),
    );
    if (result.data) {
      dispatch(commitKeyRingTree(result.data));
    }
    return result;
  }

  return { refetch };
}
