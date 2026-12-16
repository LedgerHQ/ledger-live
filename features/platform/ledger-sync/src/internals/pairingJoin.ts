import type { RefObject } from "react";
import type { Store } from "@reduxjs/toolkit";
import type { KeyRingTreeUpdate } from "@features/platform-key-ring";
import type { LedgerSyncPairingJoinOptions } from "../types";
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
 * Returns false, with none of it done, when the key ring changed since `operation` started: the
 * pairing belongs to a key ring that is gone, and the digits state to the pairing started since.
 */
export function onJoinSucceeded(
  context: PairingJoinContext,
  operation: LedgerSyncOperation,
  tree: KeyRingTreeUpdate | null,
): boolean {
  if (!isLedgerSyncOperationCurrent(context.store.getState(), operation)) return false;
  const { options, isMember: wasMember } = context.readLatest();
  if (tree) {
    const isStored = storePairedKeyRingTree(
      context.dispatch,
      operation,
      tree,
      wasMember,
      options.getActivatedEventProperties,
    );
    if (!isStored) return false;
  }
  context.setDigitsCount(null);
  context.setInput(null);
  context.submitDigits.current = null;
  options.onJoined();
  return true;
}

/**
 * The pairing failed: the app handles it, or `error` is thrown again. A failure of a pairing that
 * the key ring changed since `operation` started is ignored: it belongs to a key ring that is gone.
 */
export function onJoinFailed(
  context: PairingJoinContext,
  operation: LedgerSyncOperation,
  error: unknown,
): undefined {
  if (!isLedgerSyncOperationCurrent(context.store.getState(), operation)) return;
  if (context.readLatest().options.onFailure(error)) return;
  throw error;
}
