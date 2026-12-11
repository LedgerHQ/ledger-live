import type { Store } from "@reduxjs/toolkit";
import {
  acceptKeyRingResult,
  commitKeyRingTree,
  selectKeyRingSession,
  type KeyRingClient,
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
 * Restores the key tree with `client`, or joins the restore of this store that is in flight and
 * returns its outcome, whichever hook asks. The next call after it settled starts a new one.
 */
export function runSharedRestore(
  context: RestoreContext,
  client: KeyRingClient,
): Promise<LedgerSyncRestoreOutcome> {
  const pending = pendingRestores.get(context.store);
  if (pending) return pending;
  const restore = restoreKeyRing(context, client).finally(() => {
    pendingRestores.delete(context.store);
  });
  pendingRestores.set(context.store, restore);
  return restore;
}

// The restore in flight of each store, shared by every hook that restores, as the query library did.
const pendingRestores = new WeakMap<object, Promise<LedgerSyncRestoreOutcome>>();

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
