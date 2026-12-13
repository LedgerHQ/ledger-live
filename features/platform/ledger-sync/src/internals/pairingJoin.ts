import type { RefObject } from "react";
import type { KeyRingTreeUpdate } from "@features/platform-key-ring";
import { ledgerSyncPairingOutcome } from "../pairingOutcome";
import type { LedgerSyncPairingJoinOptions } from "../types";
import { storePairedKeyRingTree } from "./pairedTree";
import type { LedgerSyncDispatch } from "./store";

/** What a joined pairing reads when it ends: the options and the membership of the latest render. */
export type PairingJoinLatest = Readonly<{
  options: LedgerSyncPairingJoinOptions;
  isMember: boolean;
}>;

/** What the steps of a joined pairing act on. */
export type PairingJoinContext = Readonly<{
  dispatch: LedgerSyncDispatch;
  setDigitsCount: (digitsCount: number | null) => void;
  setInput: (input: string | null) => void;
  /** Sends the typed digits to the pairing, once it asked for them. */
  submitDigits: RefObject<((digits: string) => void) | null>;
  readLatest: () => PairingJoinLatest;
}>;

/** Binds the steps below to the store, the digits state and the latest render of the hook. */
export function createPairingJoinContext(
  dispatch: LedgerSyncDispatch,
  setDigitsCount: (digitsCount: number | null) => void,
  setInput: (input: string | null) => void,
  submitDigits: RefObject<((digits: string) => void) | null>,
  latest: RefObject<PairingJoinLatest>,
): PairingJoinContext {
  return { dispatch, setDigitsCount, setInput, submitDigits, readLatest: () => latest.current };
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
 */
export function onJoinSucceeded(context: PairingJoinContext, tree: KeyRingTreeUpdate | null) {
  const { options, isMember: wasMember } = context.readLatest();
  if (tree) {
    storePairedKeyRingTree(context.dispatch, tree, wasMember, options.getActivatedEventProperties);
  }
  context.setDigitsCount(null);
  context.setInput(null);
  context.submitDigits.current = null;
  options.onJoined();
}

/** The pairing failed: the app handles it, or `error` is thrown again. */
export function onJoinFailed(context: PairingJoinContext, error: unknown): undefined {
  if (context.readLatest().options.onFailure({ outcome: ledgerSyncPairingOutcome(error), error })) {
    return;
  }
  throw error;
}
