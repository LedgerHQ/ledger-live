import { walletSyncUpdate } from "@domain/entity-wallet-sync";
import { resetKeyRingState } from "@features/platform-key-ring";
import { trackLedgerSyncDeactivated } from "../analytics";
import type { LedgerSyncDestroy, LedgerSyncDestroyOptions } from "../types";
import { errorOf, ledgerSyncEndpoints } from "../internals/api";
import { useLedgerSyncDispatch } from "../internals/store";

/**
 * Deletes the Ledger Sync backup: the Cloud Sync data, then this instance from the key tree.
 * Nothing happens without a key tree stream. On success, in order: `onBeforeReset`, a new member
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
  const [deleteBackup, deletion] = ledgerSyncEndpoints.endpoints.destroyLedgerSync.useMutation();

  async function destroy() {
    try {
      await deleteBackup({ client, cloudSync }).unwrap();
    } catch (error) {
      onError?.();
      throw error;
    }
    onBeforeReset?.();
    dispatch(resetKeyRingState());
    trackLedgerSyncDeactivated();
    dispatch(walletSyncUpdate({ data: null, version: 0 }));
    onAfterReset?.();
  }

  return { destroy, isPending: deletion.isLoading, error: errorOf(deletion.error) };
}
