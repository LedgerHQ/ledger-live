import type { RefObject } from "react";
import type { Store } from "@reduxjs/toolkit";
import type { KeyRingSession, KeyRingTreeUpdate } from "@features/platform-key-ring";
import type {
  LedgerSyncPairingDropped,
  LedgerSyncPairingJoinOptions,
  LedgerSyncPairingJoinOutcome,
} from "../types";
import {
  isLedgerSyncOperationCurrent,
  startLedgerSyncOperation,
  type LedgerSyncOperation,
} from "./operation";
import { storePairedKeyRingTree } from "./pairedTree";
import type { LedgerSyncDispatch, LedgerSyncRootState } from "./store";

/** What a joined pairing reads when it ends: the options and the membership of the latest render. */
export type PairingJoinLatest = Readonly<{
  options: LedgerSyncPairingJoinOptions;
  isMember: boolean;
  /** The operation of the latest pairing this hook started, if any. */
  latestOperation: LedgerSyncOperation | null;
}>;

/** What the steps of a joined pairing act on. */
export type PairingJoinContext = Readonly<{
  store: Store<LedgerSyncRootState>;
  dispatch: LedgerSyncDispatch;
  setDigitsCount: (digitsCount: number | null) => void;
  setInput: (input: string | null) => void;
  /** Sends the typed digits to the pairing, once it asked for them. */
  submitDigits: RefObject<((digits: string) => void) | null>;
  readLatest: () => PairingJoinLatest;
  /** Makes `operation` the latest pairing of the hook, at once: it may end before any render. */
  recordLatestOperation: (operation: LedgerSyncOperation) => void;
}>;

/** Binds the steps below to the store, the digits state and the latest render of the hook. */
export function createPairingJoinContext(
  store: Store<LedgerSyncRootState>,
  dispatch: LedgerSyncDispatch,
  setDigitsCount: (digitsCount: number | null) => void,
  setInput: (input: string | null) => void,
  submitDigits: RefObject<((digits: string) => void) | null>,
  latest: RefObject<PairingJoinLatest>,
): PairingJoinContext {
  return {
    store,
    dispatch,
    setDigitsCount,
    setInput,
    submitDigits,
    readLatest: () => latest.current,
    recordLatestOperation: operation => {
      latest.current = { ...latest.current, latestOperation: operation };
    },
  };
}

/**
 * Joins the key tree of the host whose QR code was scanned, as the member of `session`: records it
 * as the latest pairing of the hook, asks for the digits, then hands its end to `onJoinSucceeded`
 * or `onJoinFailed` and resolves what they return.
 */
export async function startJoinPairing(
  context: PairingJoinContext,
  scannedUrl: string,
  session: KeyRingSession,
): Promise<LedgerSyncPairingJoinOutcome> {
  const { client, memberName } = context.readLatest().options;
  // The key ring the pairing belongs to: its result is dropped once it changed.
  const operation = startLedgerSyncOperation(context.store.getState(), session);
  context.recordLatestOperation(operation);
  // The digits of a pairing this one replaces belong to a handshake nobody waits for.
  clearDigitsState(context);
  let tree: KeyRingTreeUpdate | null;
  try {
    tree = await client.requestMembership(session, {
      memberName,
      scannedUrl,
      onRequestPairingCode: (config, submit) => {
        // The handshake of a replaced pairing goes on: it must not take the newer one's digits.
        if (!isSupersededPairing(context, operation))
          onPairingCodeRequested(context, config, submit);
      },
    });
  } catch (error) {
    return onJoinFailed(context, operation, error);
  }
  // Outside the catch: an error of `onJoined` is the app's, not a failure of the pairing.
  return onJoinSucceeded(context, operation, tree);
}

/**
 * Whether the hook started another pairing since `operation`: the newer one owns the digits state,
 * the screen and its own outcome, so the older one resolves superseded and touches nothing, nor
 * stores its key tree: the newer pairing stores its own.
 */
function isSupersededPairing(context: PairingJoinContext, operation: LedgerSyncOperation): boolean {
  return context.readLatest().latestOperation !== operation;
}

function clearDigitsState(context: PairingJoinContext) {
  context.setDigitsCount(null);
  context.setInput(null);
  context.submitDigits.current = null;
}

/**
 * The pairing of `operation` was dropped: clears the digits state and tells the app once, if it is
 * the latest pairing of this hook. No other callback runs.
 */
function dropJoinPairing(
  context: PairingJoinContext,
  operation: LedgerSyncOperation,
): LedgerSyncPairingDropped {
  const { latestOperation, options } = context.readLatest();
  if (latestOperation === operation) {
    clearDigitsState(context);
    options.onDropped();
  }
  return { type: "dropped" };
}

/** The pairing asks for the digits the host shows: keeps how many, and where to send them. */
export function onPairingCodeRequested(
  context: PairingJoinContext,
  config: Readonly<{ digits: number }>,
  submit: (digits: string) => void,
) {
  context.setDigitsCount(config.digits);
  context.submitDigits.current = submit;
}

/** Sends the typed digits to the pairing. Does nothing before it asked for them. */
export function sendPairingDigits(context: PairingJoinContext, digits: string) {
  context.submitDigits.current?.(digits);
}

/**
 * The pairing ended: stores the key tree, tracks the activation of a first key tree, clears the
 * digits state, then tells the app and returns `{ type: "joined" }`. `tree` is null when it ended
 * without a key tree to store. Returns `{ type: "superseded" }` when the hook started a newer
 * pairing since, and `{ type: "dropped" }`, with nothing stored and `onDropped` called if it is
 * the latest pairing of the hook, when the key ring changed since `operation` started or the key
 * tree was not stored.
 */
export function onJoinSucceeded(
  context: PairingJoinContext,
  operation: LedgerSyncOperation,
  tree: KeyRingTreeUpdate | null,
): LedgerSyncPairingJoinOutcome {
  if (isSupersededPairing(context, operation)) return { type: "superseded" };
  if (!isLedgerSyncOperationCurrent(context.store.getState(), operation)) {
    return dropJoinPairing(context, operation);
  }
  const { options, isMember: wasMember } = context.readLatest();
  if (tree) {
    const isStored = storePairedKeyRingTree(
      context.dispatch,
      operation,
      tree,
      wasMember,
      options.getActivatedEventProperties,
    );
    if (!isStored) return dropJoinPairing(context, operation);
  }
  clearDigitsState(context);
  options.onJoined();
  return { type: "joined" };
}

/**
 * The pairing failed: the app handles it and `{ type: "failed" }` is returned, or `error` is thrown
 * again. A pairing the hook replaced since resolves `{ type: "superseded" }`. A pairing that the
 * key ring changed since `operation` started is dropped, its failure with it: `{ type: "dropped" }`
 * is returned, and the app is told with `onDropped` if it is the latest pairing of the hook.
 */
export function onJoinFailed(
  context: PairingJoinContext,
  operation: LedgerSyncOperation,
  error: unknown,
): LedgerSyncPairingJoinOutcome {
  if (isSupersededPairing(context, operation)) return { type: "superseded" };
  if (!isLedgerSyncOperationCurrent(context.store.getState(), operation)) {
    return dropJoinPairing(context, operation);
  }
  if (context.readLatest().options.onFailure(error)) return { type: "failed" };
  throw error;
}
