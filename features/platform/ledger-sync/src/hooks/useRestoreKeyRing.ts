import type { Store } from "@reduxjs/toolkit";
import {
  acceptKeyRingResult,
  commitKeyRingTree,
  selectKeyRingSession,
  type KeyRingClient,
} from "@features/platform-key-ring";
import type { LedgerSyncRestore, LedgerSyncRestoreOutcome } from "../types";
import { errorOf, ledgerSyncApi } from "../internals/api";
import {
  useLedgerSyncDispatch,
  useLedgerSyncStore,
  type LedgerSyncDispatch,
  type LedgerSyncRootState,
} from "../internals/store";

/**
 * Reloads the key tree after another instance rotated its key. It never runs on its own: call
 * `refetch`, which retries a failure 3 times and resolves either way. A key tree that arrives
 * after Ledger Sync was reset is dropped. The hook renders nothing of the restore, so a component
 * that restores from an effect is not rendered again by it. One restore runs at a time per store:
 * a `refetch` while one is pending returns its outcome, whichever component asks.
 *
 * @example
 * ```ts
 * const { refetch: restoreKeyRing } = useRestoreKeyRing(client);
 * if (classifyKeyRingError(error) === "outdated") restoreKeyRing();
 * ```
 */
export function useRestoreKeyRing(client: KeyRingClient): LedgerSyncRestore {
  const dispatch = useLedgerSyncDispatch();
  const store = useLedgerSyncStore();

  function refetch(): Promise<LedgerSyncRestoreOutcome> {
    const pending = pendingRestores.get(store);
    if (pending) return pending;
    const restore = restoreKeyRing(client, store, dispatch).finally(() => {
      pendingRestores.delete(store);
    });
    pendingRestores.set(store, restore);
    return restore;
  }

  return { refetch };
}

// The restore in flight of each store, shared by every hook that restores, as the query library did.
const pendingRestores = new WeakMap<object, Promise<LedgerSyncRestoreOutcome>>();

async function restoreKeyRing(
  client: KeyRingClient,
  store: Store<LedgerSyncRootState>,
  dispatch: LedgerSyncDispatch,
): Promise<LedgerSyncRestoreOutcome> {
  const runSession = selectKeyRingSession(store.getState());
  // Untracked: no request state in the store, so no render of the caller per restore.
  const result = await dispatch(
    ledgerSyncApi.endpoints.restoreKeyRing.initiate({ client }, { track: false }),
  );
  if (!("data" in result) || result.data === undefined) {
    const error = "error" in result ? errorOf(result.error) : null;
    return { type: "failed", error: error ?? new Error("The restore failed") };
  }
  const isAccepted = dispatch(acceptKeyRingResult(commitKeyRingTree(result.data), runSession));
  return { type: isAccepted ? "restored" : "dropped" };
}
