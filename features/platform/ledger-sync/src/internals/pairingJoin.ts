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

function clearDigitsState(context: PairingJoinContext) {
  context.setDigitsCount(null);
  context.setInput(null);
  context.submitDigits.current = null;
}

/**
 * The pairing of `operation` was dropped: clears the digits state and tells the app once, if it is
 * the latest pairing of this hook. A pairing the hook started since owns the digits state and the
 * screen: the older one ends silently, with the same result. No other callback runs.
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
 * digits state, then tells the app. `tree` is null when it ended without a key tree to store.
 * Returns `{ type: "dropped" }`, with nothing stored and `onDropped` called if it is the latest
 * pairing of the hook, when the key ring changed since `operation` started or the key tree was
 * not stored.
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
 * changed since `operation` started is dropped, its failure with it: `{ type: "dropped" }` is
 * returned, and the app is told with `onDropped` if it is the latest pairing of the hook.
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
