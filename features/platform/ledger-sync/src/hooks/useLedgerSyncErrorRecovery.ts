import type { LedgerSyncErrorRecovery, LedgerSyncErrorRecoveryOptions } from "../types";
import { handleRecoveryError } from "../internals/errorRecovery";
import { useLedgerSyncDispatch, useLedgerSyncStore } from "../internals/store";
import { useRestoreKeyRing } from "./useRestoreKeyRing";

/**
 * Recovers from a key ring error of the members list: `member-removed` and `not-allowed` reset
 * Ledger Sync, `outdated` restores the key tree, and `tree-not-found` resets when the backend lost
 * the key tree of this instance (`isLedgerSyncTreeGone`), unless `namedTreeNotFound` ignores a
 * named `TrustchainNotFound`. A members query that resolved no members resets as
 * `unresolvedMembers` says. A reset stores a new member key, forgets the
 * members cache, so an instance that joins the same stream again does not meet the failure that
 * caused the reset, tracks `ledgersync_deactivated`, runs `onReset`, then drops the cached access
 * token. `useLedgerSyncMembers` passes each failing request once.
 *
 * @example
 * ```ts
 * const { handleError } = useLedgerSyncErrorRecovery({
 *   client,
 *   onReset: () => dispatch(setFlow({ flow: Flow.Activation, step: Step.CreateOrSynchronize })),
 *   namedTreeNotFound: "reset",
 *   unresolvedMembers: "ignore",
 * });
 * ```
 */
export function useLedgerSyncErrorRecovery({
  client,
  onReset,
  namedTreeNotFound,
  unresolvedMembers,
  logError,
}: LedgerSyncErrorRecoveryOptions): LedgerSyncErrorRecovery {
  const store = useLedgerSyncStore();
  const dispatch = useLedgerSyncDispatch();
  const { refetch: restoreKeyRing } = useRestoreKeyRing(client);

  return {
    handleError: error =>
      handleRecoveryError(
        {
          store,
          dispatch,
          client,
          restoreKeyRing,
          onReset,
          namedTreeNotFound,
          unresolvedMembers,
          logError,
        },
        error,
      ),
  };
}
