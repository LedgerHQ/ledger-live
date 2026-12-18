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
  Pick<
    LedgerSyncErrorRecoveryOptions,
    "onReset" | "namedTreeNotFound" | "unresolvedMembers" | "logError"
  >;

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
 * the key tree of this instance, unless it is a named `TrustchainNotFound` the app ignores. A
 * members query that resolved no members resets as `unresolvedMembers` says. The error is logged
 * first.
 */
export function handleRecoveryError(context: RecoveryContext, error: Error): void {
  context.logError?.(error);

  const category = classifyKeyRingError(error);
  const isKeyRingMember = selectIsKeyRingMember(context.store.getState());
  const shouldReset =
    category === "member-removed" ||
    category === "not-allowed" ||
    shouldResetOnTreeNotFound(context, error, isKeyRingMember) ||
    shouldResetOnUnresolvedMembers(context, error, isKeyRingMember);

  if (category === "outdated") void context.restoreKeyRing();
  if (shouldReset) resetLedgerSync(context);
}

function shouldResetOnTreeNotFound(
  context: RecoveryContext,
  error: Error,
  isKeyRingMember: boolean,
): boolean {
  if (!isLedgerSyncTreeGone(error, isKeyRingMember)) return false;
  return context.namedTreeNotFound === "reset" || !isNamedTreeNotFound(error);
}

function shouldResetOnUnresolvedMembers(
  context: RecoveryContext,
  error: Error,
  isKeyRingMember: boolean,
): boolean {
  return (
    error.name === "LedgerSyncMembersUnresolvedError" &&
    context.unresolvedMembers === "reset-without-key-tree" &&
    !isKeyRingMember
  );
}

/**
 * A `TrustchainNotFound` named by the key ring SDK or client: the error itself when it lost its
 * prototype, its `cause` once the client mapped it. A backend 4xx is named `LedgerAPI4xx` instead.
 */
function isNamedTreeNotFound(error: Error): boolean {
  return [error, error.cause].some(
    candidate =>
      typeof candidate === "object" &&
      candidate !== null &&
      "name" in candidate &&
      candidate.name === TREE_NOT_FOUND_NAME,
  );
}

const TREE_NOT_FOUND_NAME = "TrustchainNotFound";
