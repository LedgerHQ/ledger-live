import type { RefObject } from "react";
import type { Store } from "@reduxjs/toolkit";
import type { KeyRingTreeUpdate } from "@features/platform-key-ring";
import type { LedgerSyncPairingDropped, LedgerSyncPairingJoinOptions } from "../types";
import { isLedgerSyncOperationCurrent, type LedgerSyncOperation } from "./operation";
import { storePairedKeyRingTree } from "./pairedTree";
import type { LedgerSyncDispatch, LedgerSyncRootState } from "./store";

/** What a joined pairing reads when it ends: the options and the membership of the latest render. */
export type PairingJoinLatest = Readonly<{
  options: LedgerSyncPairingJoinOptions;
  isMember: boolean;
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
  };
}

// The latest pairing started on each store: the digits state belongs to it, not to an older one
// that ends late.
const latestPairings = new WeakMap<object, LedgerSyncOperation>();

/** A pairing of `operation` starts: it owns the digits state from now on. */
export function beginJoinPairing(context: PairingJoinContext, operation: LedgerSyncOperation) {
  latestPairings.set(context.store, operation);
}

function clearDigitsState(context: PairingJoinContext) {
  context.setDigitsCount(null);
  context.setInput(null);
  context.submitDigits.current = null;
}

/**
 * The pairing of `operation` was dropped: clears the digits state, unless a pairing started since
 * owns it, and tells the app once. No other callback runs.
 */
function dropJoinPairing(
  context: PairingJoinContext,
  operation: LedgerSyncOperation,
): LedgerSyncPairingDropped {
  if (latestPairings.get(context.store) === operation) clearDigitsState(context);
  context.readLatest().options.onDropped();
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
 * digits state, then tells the app. `tree` is null when it ended without a key tree to store.
 * Returns `{ type: "dropped" }`, with `onDropped` called and nothing stored, when the key ring
 * changed since `operation` started or the key tree was not stored.
 */
export function onJoinSucceeded(
  context: PairingJoinContext,
  operation: LedgerSyncOperation,
  tree: KeyRingTreeUpdate | null,
): true | LedgerSyncPairingDropped {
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
  return true;
}

/**
 * The pairing failed: the app handles it, or `error` is thrown again. A pairing that the key ring
 * changed since `operation` started is dropped, its failure with it: the app is told with
 * `onDropped`, and `{ type: "dropped" }` is returned.
 */
export function onJoinFailed(
  context: PairingJoinContext,
  operation: LedgerSyncOperation,
  error: unknown,
): LedgerSyncPairingDropped | undefined {
  if (!isLedgerSyncOperationCurrent(context.store.getState(), operation)) {
    return dropJoinPairing(context, operation);
  }
  if (context.readLatest().options.onFailure(error)) return;
  throw error;
}
