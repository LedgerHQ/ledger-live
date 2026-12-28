import {
  acceptKeyRingResult,
  hasKeyRingMemberKey,
  isSameKeyRingMember,
  isSameKeyRingTree,
  selectKeyRingSession,
  type KeyRingSession,
} from "@features/platform-key-ring";
import type { LedgerSyncDispatch, LedgerSyncRootState } from "./store";

/**
 * What a run of the product started on. Its result belongs to that key ring, so it is stored only
 * while the key ring still is that one.
 */
export type LedgerSyncOperation = Readonly<{
  /** The session the run calls the client with: it gives the member key. */
  session: KeyRingSession;
  /** The session of the store when the run started: it gives the key tree. */
  treeSession: KeyRingSession;
}>;

/**
 * The operation of a run starting now. A pairing started with the "session" binding passes the
 * session it was given: its member key is the one the run belongs to, its key tree the one of the
 * store when it starts.
 */
export function startLedgerSyncOperation(
  state: LedgerSyncRootState,
  session: KeyRingSession = selectKeyRingSession(state),
): LedgerSyncOperation {
  return { session, treeSession: selectKeyRingSession(state) };
}

/**
 * Whether the key ring still is the one `operation` started on: the same member key, so no reset
 * or new member key since, and the same key tree, so no rotation, pairing, activation or restore
 * stored another one. An operation without a member key belongs to no key ring.
 */
export function isLedgerSyncOperationCurrent(
  state: LedgerSyncRootState,
  { session, treeSession }: LedgerSyncOperation,
): boolean {
  const current = selectKeyRingSession(state);
  return (
    hasKeyRingMemberKey(session) &&
    isSameKeyRingMember(current, session) &&
    isSameKeyRingTree(current, treeSession)
  );
}

/**
 * Whether the key ring changed since `operation` started: it had a member key and no longer is
 * the same member and key tree. An operation that never had a member key was not superseded: a
 * failure of it is its own.
 */
export function isLedgerSyncOperationSuperseded(
  state: LedgerSyncRootState,
  operation: LedgerSyncOperation,
): boolean {
  return hasKeyRingMemberKey(operation.session) && !isLedgerSyncOperationCurrent(state, operation);
}

/**
 * Dispatches `action` unless the key ring changed since `operation` started, as
 * `isLedgerSyncOperationCurrent` reads it. Returns whether it was dispatched. A thunk.
 */
export function acceptLedgerSyncResult<A>(action: A, operation: LedgerSyncOperation) {
  return function accept(dispatch: LedgerSyncDispatch, getState: () => LedgerSyncRootState) {
    if (!isLedgerSyncOperationCurrent(getState(), operation)) return false;
    return dispatch(acceptKeyRingResult(action, operation.session));
  };
}

/** Whether two operations started on the same member and the same key tree. */
export function isSameLedgerSyncOperation(a: LedgerSyncOperation, b: LedgerSyncOperation): boolean {
  return (
    isSameKeyRingMember(a.session, b.session) && isSameKeyRingTree(a.treeSession, b.treeSession)
  );
}
