import type { Store } from "@reduxjs/toolkit";
import {
  classifyKeyRingError,
  commitKeyRingTree,
  type KeyRingClient,
  type KeyRingErrorCategory,
  type KeyRingSession,
} from "@features/platform-key-ring";
import type { LedgerSyncRestoreOutcome } from "../types";
import { trackLedgerSyncDeactivated } from "./analytics";
import { errorOf, ledgerSyncApi } from "./api";
import {
  acceptLedgerSyncResult,
  isLedgerSyncOperationCurrent,
  isSameLedgerSyncOperation,
  startLedgerSyncOperation,
  type LedgerSyncOperation,
  isLedgerSyncOperationSuperseded,
} from "./operation";
import { resetLedgerSyncKeyRing } from "./reset";
import type { LedgerSyncDispatch, LedgerSyncRootState } from "./store";

/** What a restore acts on: the store it reads the session from, and its dispatch. */
export type RestoreContext = Readonly<{
  store: Store<LedgerSyncRootState>;
  dispatch: LedgerSyncDispatch;
}>;

/**
 * How a restore runs, which each origin chooses: the error recovery retries a failure and restores
 * for the session of the store, the watcher restores once for the session it was given.
 */
export type RestoreOptions = Readonly<{
  retry: boolean;
  /** Omitted: the session of the store when the restore starts. */
  session?: KeyRingSession;
  /** Whether the app replaced the client since the restore started. Omitted: never. */
  isClientReplaced?: () => boolean;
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
 * the same client, retry choice and operation (the member and the key tree it started on), and
 * returns its outcome, whichever origin asks. The next call after it settled starts a new one.
 *
 * The result, a key tree or a failure, is validated when the restore ends: it is `dropped` when a
 * newer restore started, when the app replaced the client since (another backend), or when the
 * key ring changed since this one started (a reset, a new member key, a rotation, a pairing, an
 * activation or another restore stored another key tree).
 */
export function runSharedRestore(
  context: RestoreContext,
  client: KeyRingClient,
  { retry, session, isClientReplaced = isNeverReplaced }: RestoreOptions,
): Promise<LedgerSyncRestoreOutcome> {
  const operation = startLedgerSyncOperation(context.store.getState(), session);
  // A late call with a session the key ring left must not supersede the restore that is current.
  if (isLedgerSyncOperationSuperseded(context.store.getState(), operation)) {
    return Promise.resolve({ type: "dropped" });
  }
  const pending = pendingRestores.get(context.store);
  if (pending && pending.client === client && pending.retry === retry) {
    if (isSameLedgerSyncOperation(pending.operation, operation)) {
      pending.clientReplacementChecks.add(isClientReplaced);
      return pending.outcome;
    }
  }
  const generation = (latestRestoreGenerations.get(context.store) ?? 0) + 1;
  latestRestoreGenerations.set(context.store, generation);
  // Every caller that joins is asked too: the one that started the restore may be gone while another
  // one saw the backend switch.
  const clientReplacementChecks = new Set([isClientReplaced]);
  const run = {
    retry,
    operation,
    generation,
    isClientReplaced: () => [...clientReplacementChecks].some(isReplaced => isReplaced()),
  };
  const outcome = restoreKeyRing(context, client, run).finally(() => {
    if (pendingRestores.get(context.store)?.outcome === outcome) {
      pendingRestores.delete(context.store);
    }
  });
  pendingRestores.set(context.store, {
    client,
    retry,
    operation,
    outcome,
    clientReplacementChecks,
  });
  return outcome;
}

/**
 * The `onRefreshNeeded` step of the wallet sync watcher: restores once for `session`, and resets
 * Ledger Sync when the restore failed with one of `resetCategories`. A restore that was dropped, as
 * one of a client `isClientReplaced` says the app replaced, or that failed with another category,
 * changes nothing.
 */
export async function restoreForRefresh(
  context: RestoreContext,
  client: KeyRingClient,
  session: KeyRingSession,
  resetCategories: ReadonlySet<KeyRingErrorCategory>,
  isClientReplaced?: () => boolean,
): Promise<void> {
  const outcome = await runSharedRestore(context, client, {
    retry: false,
    session,
    isClientReplaced,
  });
  if (outcome.type !== "failed") return;
  const category = classifyKeyRingError(outcome.error);
  if (category === undefined || !resetCategories.has(category)) return;
  if (resetLedgerSyncKeyRing(context.dispatch, session)) trackLedgerSyncDeactivated();
}

// The restore in flight of each store, shared by the origins that restore with the same client,
// retry choice and operation, as the query library did.
const pendingRestores = new WeakMap<
  object,
  Readonly<{
    client: KeyRingClient;
    retry: boolean;
    operation: LedgerSyncOperation;
    outcome: Promise<LedgerSyncRestoreOutcome>;
    clientReplacementChecks: Set<() => boolean>;
  }>
>();

// The latest restore started on each store: a restore that a newer one superseded is dropped, even
// when the newer one finished first. Covers a client replaced in between.
const latestRestoreGenerations = new WeakMap<object, number>();

async function restoreKeyRing(
  { store, dispatch }: RestoreContext,
  client: KeyRingClient,
  run: Readonly<{
    retry: boolean;
    operation: LedgerSyncOperation;
    generation: number;
    isClientReplaced: () => boolean;
  }>,
): Promise<LedgerSyncRestoreOutcome> {
  const { retry, operation, generation, isClientReplaced } = run;
  // Untracked: no request state in the store, so no render of the caller per restore.
  const result = await dispatch(
    ledgerSyncApi.endpoints.restoreKeyRing.initiate({ client, retry }, { track: false }),
  );
  // A failure is validated as a key tree is: one that a newer restore, a replaced client (the old
  // backend) or a key ring change left behind says nothing about the current key ring.
  const isCurrent =
    latestRestoreGenerations.get(store) === generation &&
    !isClientReplaced() &&
    isLedgerSyncOperationCurrent(store.getState(), operation);
  if (!isCurrent) return { type: "dropped" };
  if (!("data" in result) || result.data === undefined) {
    const error = "error" in result ? errorOf(result.error) : null;
    return { type: "failed", error: error ?? new Error("The restore failed") };
  }
  const isAccepted = dispatch(acceptLedgerSyncResult(commitKeyRingTree(result.data), operation));
  return { type: isAccepted ? "restored" : "dropped" };
}

function isNeverReplaced(): boolean {
  return false;
}
