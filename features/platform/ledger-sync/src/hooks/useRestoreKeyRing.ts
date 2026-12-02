import { commitKeyRingTree, type KeyRingClient } from "@features/platform-key-ring";
import type { LedgerSyncRestore } from "../types";
import { ledgerSyncEndpoints } from "../internals/api";
import { useLedgerSyncDispatch } from "../internals/store";

/**
 * Reloads the key tree after another instance rotated its key. It never runs on its own: call
 * `refetch`, which retries a failure 3 times and resolves either way.
 *
 * @example
 * ```ts
 * const { refetch: restoreKeyRing } = useRestoreKeyRing(client);
 * if (classifyKeyRingError(error) === "outdated") restoreKeyRing();
 * ```
 */
export function useRestoreKeyRing(client: KeyRingClient): LedgerSyncRestore {
  const dispatch = useLedgerSyncDispatch();
  const [restore] = ledgerSyncEndpoints.endpoints.restoreKeyRing.useMutation();

  async function refetch() {
    const result = await restore(client);
    if (result.data) {
      dispatch(commitKeyRingTree(result.data));
    }
    return result;
  }

  return { refetch };
}
