import type { Store } from "@reduxjs/toolkit";
import {
  acceptKeyRingResult,
  commitKeyRingTree,
  isSameKeyRingMember,
  selectKeyRingSession,
  type KeyRingClient,
  type KeyRingSession,
} from "@features/platform-key-ring";
import type { LedgerSyncRestoreOutcome } from "../types";
import { errorOf, ledgerSyncApi } from "./api";
import type { LedgerSyncDispatch, LedgerSyncRootState } from "./store";

/** What a restore acts on: the store it reads the session from, and its dispatch. */
export type RestoreContext = Readonly<{
  store: Store<LedgerSyncRootState>;
  dispatch: LedgerSyncDispatch;
}>;

/** Binds the restore below to the store of the app. */
export function createRestoreContext(
  store: Store<LedgerSyncRootState>,
  dispatch: LedgerSyncDispatch,
): RestoreContext {
  return { store, dispatch };
}

/**
 * Restores the key tree with `client`, or joins the restore of this store that is in flight with
 * the same client and for the same member, and returns its outcome, whichever hook asks. The next
 * call after it settled starts a new one.
 */
export function runSharedRestore(
  context: RestoreContext,
  client: KeyRingClient,
): Promise<LedgerSyncRestoreOutcome> {
  const session = selectKeyRingSession(context.store.getState());
  const pending = pendingRestores.get(context.store);
  if (pending && pending.client === client && isSameKeyRingMember(pending.session, session)) {
    return pending.outcome;
  }
  const outcome = restoreKeyRing(context, client).finally(() => {
    if (pendingRestores.get(context.store)?.outcome === outcome) {
      pendingRestores.delete(context.store);
    }
  });
  pendingRestores.set(context.store, { client, session, outcome });
  return outcome;
}

// The restore in flight of each store, shared by the hooks that restore with the same client and
// for the same member, as the query library did.
const pendingRestores = new WeakMap<
  object,
  Readonly<{
    client: KeyRingClient;
    session: KeyRingSession;
    outcome: Promise<LedgerSyncRestoreOutcome>;
  }>
>();

async function restoreKeyRing(
  { store, dispatch }: RestoreContext,
  client: KeyRingClient,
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
