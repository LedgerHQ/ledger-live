import { useEffect, useRef } from "react";
import type { LedgerSyncDestroy, LedgerSyncDestroyOptions } from "../types";
import { errorOf, ledgerSyncApi } from "../internals/api";
import { createDestroyContext, destroyLedgerSyncBackup } from "../internals/destroy";
import { useLedgerSyncDispatch, useLedgerSyncStore } from "../internals/store";

/**
 * Deletes the Ledger Sync backup: the Cloud Sync data, then this instance from the key tree, and
 * resolves a `LedgerSyncDestroyOutcome` that tells what happened: `destroyed`, `local-reset` (no
 * key tree, so nothing remote to delete), `unavailable` (no member key yet, nothing done) or
 * `superseded` (the key ring was reset or joined again meanwhile: nothing is reset, the new key
 * ring is not wiped). On `destroyed` and `local-reset`, in order: `onBeforeReset`, a new member
 * key, `ledgersync_deactivated`, an empty wallet sync state, `onAfterReset`. A failure rejects
 * after `onError`; one that leaves the Cloud Sync data deleted is a `LedgerSyncDestroyPartialError`
 * and the next `destroy` deletes it again before it leaves the key tree. A failure that arrives after the key
 * ring was reset or joined again is `superseded` too, and `error` shows nothing of it. A `destroy` while one is pending for
 * the same key ring joins it: its
 * callbacks run too, and every hook of the store shows the same `isPending` and `error`.
 *
 * @example
 * ```ts
 * const { destroy } = useDestroyLedgerSync({
 *   client,
 *   cloudSync: useCloudSyncSDK(),
 *   onAfterReset: () => setCurrentStep(Steps.Activation),
 * });
 * const outcome = await destroy();
 * ```
 */
export function useDestroyLedgerSync({
  client,
  cloudSync,
  onBeforeReset,
  onAfterReset,
  onError,
}: LedgerSyncDestroyOptions): LedgerSyncDestroy {
  const dispatch = useLedgerSyncDispatch();
  const store = useLedgerSyncStore();
  const [deleteBackup, deletion] = ledgerSyncApi.endpoints.destroyLedgerSync.useMutation({
    // One deletion per store: every hook shows the request state of the one in flight.
    fixedCacheKey: DESTROY_REQUEST_KEY,
  });
  // A deletion outlives renders, and the `reset` of a mutation changes with every request: the one
  // of the latest render forgets the request that is on screen.
  const resetDeletion = useRef(deletion.reset);
  useEffect(() => {
    resetDeletion.current = deletion.reset;
  });

  return {
    destroy: () =>
      destroyLedgerSyncBackup(createDestroyContext(store, dispatch), {
        client,
        cloudSync,
        deleteBackup,
        callbacks: { onBeforeReset, onAfterReset, onError },
        resetRequest: () => resetDeletion.current(),
      }),
    isPending: deletion.isLoading,
    error: errorOf(deletion.error),
  };
}

const DESTROY_REQUEST_KEY = "ledgerSyncDestroy";
