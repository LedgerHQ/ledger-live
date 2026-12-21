import type { Store } from "@reduxjs/toolkit";
import { selectIsKeyRingMember } from "@domain/entity-key-ring";
import { classifyKeyRingError, type KeyRingClient } from "@features/platform-key-ring";
import { isLedgerSyncTreeGone } from "../logic/errors";
import type { LedgerSyncErrorRecoveryOptions } from "../types";
import { trackLedgerSyncDeactivated } from "./analytics";
import { resetLedgerSyncKeyRing } from "./reset";
import type { LedgerSyncDispatch, LedgerSyncRootState } from "./store";

/** What a recovery acts on: the store it reads and resets, and the app's choices. */
export type RecoveryContext = Readonly<{
  store: Store<LedgerSyncRootState>;
  dispatch: LedgerSyncDispatch;
  client: KeyRingClient;
  /** Restores the key tree, as `useRestoreKeyRing` does. */
  restoreKeyRing: () => Promise<unknown>;
}> &
  Pick<LedgerSyncErrorRecoveryOptions, "onReset" | "resetOnUnresolvedMembers" | "logError">;

/**
 * Resets Ledger Sync for good: a new member key, the members cache forgotten, so a key ring that
 * joins the same stream again does not meet the failure that caused the reset, then
 * `ledgersync_deactivated`, `onReset`, and the cached access token dropped.
 */
export function resetLedgerSync(context: RecoveryContext): void {
  resetLedgerSyncKeyRing(context.dispatch);
  trackLedgerSyncDeactivated();
  context.onReset();
  context.client.invalidateAuth();
}

/**
 * Recovers from a key ring error of the members list: `member-removed` and `not-allowed` reset
 * Ledger Sync, `outdated` restores the key tree, and `tree-not-found` resets when the backend lost
 * the key tree of this instance. A members query that resolved no members resets too, when the app
 * asks for it. The error is logged first.
 */
export function handleRecoveryError(context: RecoveryContext, error: Error): void {
  context.logError?.(error);

  const category = classifyKeyRingError(error);
  const isKeyRingMember = selectIsKeyRingMember(context.store.getState());
  const isUnresolvedMembers = error.name === "LedgerSyncMembersUnresolvedError";
  const shouldReset =
    category === "member-removed" ||
    category === "not-allowed" ||
    isLedgerSyncTreeGone(error, isKeyRingMember) ||
    (context.resetOnUnresolvedMembers && isUnresolvedMembers);

  if (category === "outdated") void context.restoreKeyRing();
  if (shouldReset) resetLedgerSync(context);
}
