import { walletSyncUpdate } from "@domain/entity-wallet-sync";
import {
  acceptKeyRingResult,
  isSameKeyRingMember,
  resetKeyRingState,
  selectKeyRingSession,
} from "@features/platform-key-ring";
import { trackLedgerSyncDeactivated } from "../internals/analytics";
import type { LedgerSyncDestroy, LedgerSyncDestroyOptions } from "../types";
import { errorOf, ledgerSyncApi } from "../internals/api";
import { useLedgerSyncDispatch, useLedgerSyncStore } from "../internals/store";

/**
 * Deletes the Ledger Sync backup: the Cloud Sync data, then this instance from the key tree.
 * Nothing happens without a key tree stream. If the key ring was reset or joined again while it
 * ran, nothing is reset: the new key ring is not wiped. On success, in order: `onBeforeReset`, a new member
 * key, `ledgersync_deactivated`, an empty wallet sync state, `onAfterReset`.
 *
 * @example
 * ```ts
 * const { destroy } = useDestroyLedgerSync({
 *   client,
 *   cloudSync: useCloudSyncSDK(),
 *   onAfterReset: () => setCurrentStep(Steps.Activation),
 * });
 * await destroy();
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
  const [deleteBackup, deletion] = ledgerSyncApi.endpoints.destroyLedgerSync.useMutation();

  async function destroy() {
    const startSession = selectKeyRingSession(store.getState());
    try {
      await deleteBackup({ client, cloudSync }).unwrap();
    } catch (error) {
      onError?.();
      throw error;
    }
    if (!isSameKeyRingMember(selectKeyRingSession(store.getState()), startSession)) return;
    onBeforeReset?.();
    const isReset = dispatch(acceptKeyRingResult(resetKeyRingState(), startSession));
    if (!isReset) return;
    trackLedgerSyncDeactivated();
    dispatch(walletSyncUpdate({ data: null, version: 0 }));
    onAfterReset?.();
  }

  return { destroy, isPending: deletion.isLoading, error: errorOf(deletion.error) };
}
