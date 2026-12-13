import type { RefObject } from "react";
import {
  classifyKeyRingError,
  KeyRingPairingClosedError,
  type KeyRingTreeUpdate,
} from "@features/platform-key-ring";
import { ledgerSyncPairingOutcome } from "../pairingOutcome";
import type { LedgerSyncPairingHostOptions } from "../types";
import { invalidateLedgerSyncMembers } from "./api";
import { storePairedKeyRingTree } from "./pairedTree";
import type { LedgerSyncDispatch } from "./store";

/** A channel that closed after at least this long shows a new QR code. */
export const MIN_TIME_TO_REFRESH = 30_000;

/** What a pairing reads when it ends: the options, the membership and the `start` of the latest render. */
export type PairingHostLatest = Readonly<{
  options: LedgerSyncPairingHostOptions;
  isMember: boolean;
  start: () => void;
}>;

/** What the steps of a hosted pairing act on. */
export type PairingHostContext = Readonly<{
  dispatch: LedgerSyncDispatch;
  setUrl: (url: string | null) => void;
  readLatest: () => PairingHostLatest;
}>;

/** Binds the steps below to the store, the QR code state and the latest render of the hook. */
export function createPairingHostContext(
  dispatch: LedgerSyncDispatch,
  setUrl: (url: string | null) => void,
  latest: RefObject<PairingHostLatest>,
): PairingHostContext {
  return { dispatch, setUrl, readLatest: () => latest.current };
}

/**
 * A pairing ended: stores the key tree, tracks the activation of a first key tree, tells the app
 * before or after the members list is fetched again, then clears the QR code and the digits.
 * `tree` is null when the pairing ended without a key tree to store.
 */
export function onPairingSucceeded(context: PairingHostContext, tree: KeyRingTreeUpdate | null) {
  const { options, isMember: wasMember } = context.readLatest();
  if (tree) {
    storePairedKeyRingTree(context.dispatch, tree, wasMember, options.getActivatedEventProperties);
  }
  if (options.notifyPaired === "before-members-refresh") options.onPaired();
  context.dispatch(invalidateLedgerSyncMembers());
  if (options.notifyPaired === "after-members-refresh") options.onPaired();
  context.setUrl(null);
  options.onDigitsCleared();
}

/**
 * A pairing failed: a channel closed after `MIN_TIME_TO_REFRESH` starts a new pairing, a channel
 * closed sooner is dropped, and any other failure goes to the app with its outcome and a restart.
 */
export function onPairingFailed(context: PairingHostContext, error: Error) {
  const { options, start: restart } = context.readLatest();
  const category = classifyKeyRingError(error);
  if (category === "pairing-closed") {
    const elapsedMs = error instanceof KeyRingPairingClosedError ? error.elapsedMs : undefined;
    if (elapsedMs !== undefined && elapsedMs >= MIN_TIME_TO_REFRESH) restart();
    return;
  }
  options.onFailure({ outcome: ledgerSyncPairingOutcome(error), error, restart });
}
