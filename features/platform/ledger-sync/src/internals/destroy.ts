import type { Store } from "@reduxjs/toolkit";
import { walletSyncUpdate } from "@domain/entity-wallet-sync";
import {
  isSameKeyRingMember,
  selectKeyRingSession,
  type KeyRingClient,
  type KeyRingSession,
  type KeyRingStreamRef,
} from "@features/platform-key-ring";
import type {
  LedgerSyncCloudSyncPort,
  LedgerSyncDestroyOptions,
  LedgerSyncDestroyOutcome,
} from "../types";
import { LedgerSyncDestroyPartialError } from "../errors";
import { trackLedgerSyncDeactivated } from "./analytics";
import type {
  LedgerSyncBackupDeletion,
  LedgerSyncDeletionMemory,
  LedgerSyncDestroyArg,
} from "./api";
import {
  isSameLedgerSyncOperation,
  startLedgerSyncOperation,
  type LedgerSyncOperation,
} from "./operation";
import { resetLedgerSyncKeyRing } from "./reset";
import type { LedgerSyncDispatch, LedgerSyncRootState } from "./store";

/** What a deletion acts on: the store it reads the key ring from, and its dispatch. */
export type DestroyContext = Readonly<{
  store: Store<LedgerSyncRootState>;
  dispatch: LedgerSyncDispatch;
}>;

/** What a deletion asks of the app. */
export type DestroyRequest = Readonly<{
  client: KeyRingClient;
  cloudSync: LedgerSyncCloudSyncPort;
  /** The mutation of `ledgerSyncApi`, so the hook can show the request state. */
  deleteBackup: (
    arg: LedgerSyncDestroyArg,
  ) => Readonly<{ unwrap: () => Promise<LedgerSyncBackupDeletion> }>;
  callbacks: Pick<LedgerSyncDestroyOptions, "onBeforeReset" | "onAfterReset" | "onError">;
  /** Forgets the request state of the mutation, which would show the failure of a superseded one. */
  resetRequest: () => void;
}>;

/** Binds the deletion below to the store of the app. */
export function createDestroyContext(
  store: Store<LedgerSyncRootState>,
  dispatch: LedgerSyncDispatch,
): DestroyContext {
  return { store, dispatch };
}

/**
 * Deletes the Ledger Sync backup, or joins the deletion of this store in flight for the same
 * client, member and key tree, and resolves how it ended. See `LedgerSyncDestroyOutcome`; a
 * failure rejects, after `onError`, unless the key ring was reset or joined again meanwhile: the
 * outcome is then `superseded`, with whether the Cloud Sync data was deleted.
 *
 * In order: the Cloud Sync data, the membership of the key tree, then, if the key ring still has
 * the member the deletion started with, `onBeforeReset`, the reset, `ledgersync_deactivated`, the
 * empty wallet sync state and `onAfterReset`. A callback that throws does not stop these steps:
 * the first error is thrown once they ran. A joined call adds its callbacks: every caller's
 * `onBeforeReset`, `onAfterReset` and `onError` run, in the order of the calls, and every caller
 * gets the same outcome.
 */
export function destroyLedgerSyncBackup(
  context: DestroyContext,
  request: DestroyRequest,
): Promise<LedgerSyncDestroyOutcome> {
  const operation = startLedgerSyncOperation(context.store.getState());
  const pending = pendingDeletions.get(context.store);
  if (pending && pending.client === request.client) {
    if (isSameLedgerSyncOperation(pending.operation, operation)) {
      pending.callers.push(callerOf(request));
      return pending.outcome;
    }
  }
  const callers = [callerOf(request)];
  const outcome = runDeletion(context, request, operation, callers).finally(() => {
    if (pendingDeletions.get(context.store)?.outcome === outcome) {
      pendingDeletions.delete(context.store);
    }
  });
  pendingDeletions.set(context.store, { client: request.client, operation, outcome, callers });
  return outcome;
}

// The deletion in flight of each store: a second `destroy` of the same member and key tree joins
// it instead of deleting twice.
const pendingDeletions = new WeakMap<
  object,
  Readonly<{
    client: KeyRingClient;
    operation: LedgerSyncOperation;
    outcome: Promise<LedgerSyncDestroyOutcome>;
    /** The callers of this deletion, the first one and those that joined it since. */
    callers: DestroyCaller[];
  }>
>();

type DestroyCaller = Pick<DestroyRequest, "callbacks" | "resetRequest">;

function callerOf({ callbacks, resetRequest }: DestroyRequest): DestroyCaller {
  return { callbacks, resetRequest };
}

// What each store deleted through each client of a deletion that failed half way, until one ends or
// the member changes: another client reaches another backend, whose data is not deleted yet. The
// wallet sync state saved by the deletion tells whether a document was saved since, a watcher
// upload included: the Cloud Sync data then is back, and the next attempt deletes it again.
const memories = new WeakMap<
  object,
  WeakMap<
    object,
    { session: KeyRingSession; streamRef: KeyRingStreamRef; walletSyncState: unknown }
  >
>();

function deletionMemoryOf(
  store: Store<LedgerSyncRootState>,
  client: object,
): LedgerSyncDeletionMemory {
  const readWalletSyncState = () => store.getState().walletSync?.walletSyncState;
  const ofClient = () => {
    let clients = memories.get(store);
    if (!clients) {
      clients = new WeakMap();
      memories.set(store, clients);
    }
    return clients;
  };
  return {
    isCloudSyncDeleted(session, streamRef) {
      const remembered = memories.get(store)?.get(client);
      return (
        remembered !== undefined &&
        remembered.walletSyncState === readWalletSyncState() &&
        isSameKeyRingMember(remembered.session, session) &&
        remembered.streamRef.treeId === streamRef.treeId &&
        remembered.streamRef.streamPath === streamRef.streamPath
      );
    },
    rememberCloudSyncDeleted(session, streamRef) {
      ofClient().set(client, { session, streamRef, walletSyncState: readWalletSyncState() });
    },
    forget() {
      memories.get(store)?.delete(client);
    },
  };
}

async function runDeletion(
  context: DestroyContext,
  { client, cloudSync, deleteBackup }: DestroyRequest,
  operation: LedgerSyncOperation,
  callers: readonly DestroyCaller[],
): Promise<LedgerSyncDestroyOutcome> {
  const { store } = context;
  let deletion: LedgerSyncBackupDeletion;
  try {
    deletion = await deleteBackup({
      client,
      cloudSync,
      memory: deletionMemoryOf(store, client),
    }).unwrap();
  } catch (error) {
    return endFailedDeletion(store, operation, callers, error);
  }
  if (deletion.type === "no-member-key") return { type: "unavailable", reason: "no-member-key" };
  if (deletion.type === "superseded") return { type: "superseded", backupDeleted: false };
  return resetAfterDeletion(context, operation, callers, deletion);
}

/**
 * The end of a deletion that failed: superseded when the key ring was reset or joined again
 * meanwhile, as the failure is not the current one's; otherwise every caller's `onError`, then the
 * failure is thrown.
 */
function endFailedDeletion(
  store: Store<LedgerSyncRootState>,
  operation: LedgerSyncOperation,
  callers: readonly DestroyCaller[],
  error: unknown,
): LedgerSyncDestroyOutcome {
  if (!isSameKeyRingMember(selectKeyRingSession(store.getState()), operation.session)) {
    // The request state is shared by every deletion of the store: a newer one may own it now.
    const ownsRequestState = pendingDeletions.get(store)?.callers === callers;
    if (ownsRequestState) for (const caller of callers) caller.resetRequest();
    return { type: "superseded", backupDeleted: error instanceof LedgerSyncDestroyPartialError };
  }
  for (const caller of callers) caller.callbacks.onError?.();
  throw error;
}

/** The reset after a deletion that reached the backends, or found nothing to delete there. */
function resetAfterDeletion(
  { store, dispatch }: DestroyContext,
  { session }: LedgerSyncOperation,
  callers: readonly DestroyCaller[],
  deletion:
    | Readonly<{ type: "deleted"; treeDestroyed: boolean }>
    | Readonly<{ type: "no-key-tree" }>,
): LedgerSyncDestroyOutcome {
  const backupDeleted = deletion.type === "deleted";
  // Only the member must be the same: a key tree stored in between is the one this member left.
  if (!isSameKeyRingMember(selectKeyRingSession(store.getState()), session)) {
    return { type: "superseded", backupDeleted };
  }
  const callbacks = callbackRunner();
  for (const caller of callers) callbacks.run(caller.callbacks.onBeforeReset);
  if (!resetLedgerSyncKeyRing(dispatch, session)) return { type: "superseded", backupDeleted };
  trackLedgerSyncDeactivated();
  dispatch(walletSyncUpdate({ data: null, version: 0 }));
  for (const caller of callers) callbacks.run(caller.callbacks.onAfterReset);
  callbacks.throwFirstFailure();
  return deletion.type === "deleted"
    ? { type: "destroyed", treeDestroyed: deletion.treeDestroyed }
    : { type: "local-reset" };
}

/** Runs the app callbacks so that one that throws does not stop the others. */
function callbackRunner() {
  const failures: unknown[] = [];
  return {
    run(callback: (() => void) | undefined) {
      try {
        callback?.();
      } catch (error) {
        failures.push(error);
      }
    },
    throwFirstFailure() {
      if (failures.length > 0) throw failures[0];
    },
  };
}
