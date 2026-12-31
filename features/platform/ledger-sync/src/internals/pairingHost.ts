import type { RefObject } from "react";
import type { SerializedError, Store } from "@reduxjs/toolkit";
import {
  classifyKeyRingError,
  KeyRingPairingClosedError,
  hasKeyRingMemberKey,
  type KeyRingSession,
  type KeyRingTreeUpdate,
} from "@features/platform-key-ring";
import type { LedgerSyncPairingHostOptions } from "../types";
import { errorOf, invalidateLedgerSyncMembers, type LedgerSyncMembershipRequestArg } from "./api";
import {
  isLedgerSyncOperationCurrent,
  startLedgerSyncOperation,
  type LedgerSyncOperation,
} from "./operation";
import { storePairedKeyRingTree } from "./pairedTree";
import type { LedgerSyncDispatch, LedgerSyncRootState } from "./store";

/** A channel that closed after at least this long shows a new QR code. */
export const MIN_TIME_TO_REFRESH = 30_000;

/** What a pairing reads when it ends: the options, the membership, the `start` and the latest pairing of the latest render. */
export type PairingHostLatest = Readonly<{
  options: LedgerSyncPairingHostOptions;
  isMember: boolean;
  start: () => void;
  /** The operation of the latest pairing this hook started, if any. */
  latestOperation: LedgerSyncOperation | null;
  /** Forgets the request state of the pairing: `reset` of the mutation of the latest render. */
  resetPairing: () => void;
  /** Ends the request of the latest pairing this hook started, if any. */
  abortLatestRequest: (() => void) | null;
}>;

/** What the steps of a hosted pairing act on. */
export type PairingHostContext = Readonly<{
  store: Store<LedgerSyncRootState>;
  dispatch: LedgerSyncDispatch;
  setUrl: (url: string | null) => void;
  /** Forgets the request state of the pairing, so the hook shows no error for a dropped one. */
  resetRequest: () => void;
  readLatest: () => PairingHostLatest;
  /** Makes `operation` the latest pairing of the hook, at once: it may end before any render. */
  recordLatestOperation: (operation: LedgerSyncOperation) => void;
  /** Keeps how to end the request of the latest pairing, for the pairing that replaces it. */
  recordLatestRequest: (abort: () => void) => void;
}>;

/**
 * The pairing of `operation` was dropped: clears the QR code and the request state, which would
 * show a failure of a pairing that nobody waits for, and tells the app once, if it is the
 * latest pairing of this hook. A pairing the hook started since owns the QR code and the screen:
 * the older one ends silently. No other callback runs.
 */
function dropHostPairing(context: PairingHostContext, operation: LedgerSyncOperation) {
  const { latestOperation, options } = context.readLatest();
  if (latestOperation !== operation) return;
  context.setUrl(null);
  context.resetRequest();
  options.onDropped();
}

/**
 * Whether the hook started another pairing since `operation`: the newer one owns the QR code, the
 * screen and its own outcome, so the older one ends silently, success or failure. It stores no key
 * tree either: the newer pairing stores its own.
 */
function isSupersededPairing(context: PairingHostContext, operation: LedgerSyncOperation): boolean {
  return context.readLatest().latestOperation !== operation;
}

/** Binds the steps below to the store, the QR code state and the latest render of the hook. */
export function createPairingHostContext(
  store: Store<LedgerSyncRootState>,
  dispatch: LedgerSyncDispatch,
  setUrl: (url: string | null) => void,
  resetRequest: () => void,
  latest: RefObject<PairingHostLatest>,
): PairingHostContext {
  return {
    store,
    dispatch,
    setUrl,
    resetRequest,
    readLatest: () => latest.current,
    recordLatestOperation: operation => {
      latest.current = { ...latest.current, latestOperation: operation };
    },
    recordLatestRequest: abort => {
      latest.current = { ...latest.current, abortLatestRequest: abort };
    },
  };
}

/** What starts a hosted pairing: the session it binds, and the mutation that runs it. */
export type HostPairingStart = Readonly<{
  startSession: KeyRingSession;
  startBinding: LedgerSyncPairingHostOptions["startBinding"];
  acceptMembershipRequest: (arg: LedgerSyncMembershipRequestArg) => PromiseLike<
    { data: KeyRingTreeUpdate | null } | { error: Error | SerializedError }
  > & {
    abort: () => void;
  };
}>;

/**
 * Starts a hosted pairing when `startSession` has a member key: records it as the latest pairing
 * of the hook, runs the mutation with the latest options, then hands its end to
 * `onPairingSucceeded` or `onPairingFailed`. The "session" binding pairs `startSession`; the
 * "member-key" binding pairs the session of the store once the network is up.
 */
export function startHostPairing(
  context: PairingHostContext,
  { startSession, startBinding, acceptMembershipRequest }: HostPairingStart,
): void {
  if (!hasKeyRingMemberKey(startSession)) return;
  const { options, abortLatestRequest: abortReplacedRequest } = context.readLatest();
  const boundSession = startBinding === "session" ? startSession : undefined;
  // The key ring the pairing belongs to: its result is dropped once it changed.
  const operation = startLedgerSyncOperation(context.store.getState(), boundSession);
  context.recordLatestOperation(operation);
  // The QR code of a pairing this one replaces leads to a handshake nobody waits for.
  context.setUrl(null);
  // The handshake of a replaced pairing goes on: its QR code and digits must not cover the newer one.
  const whileLatest =
    <Args extends unknown[]>(step: (...args: Args) => void) =>
    (...args: Args) => {
      if (!isSupersededPairing(context, operation)) step(...args);
    };
  const request = acceptMembershipRequest({
    client: options.client,
    getStartSession: () => boundSession,
    getPairingOptions: () => ({
      memberName: options.memberName,
      onDisplayQRCode: whileLatest(context.setUrl),
      onDisplayDigits: whileLatest((digits: string) =>
        context.readLatest().options.onDisplayDigits(digits),
      ),
    }),
  });
  // A pending request holds back the members refresh of a newer pairing that succeeds.
  abortReplacedRequest?.();
  context.recordLatestRequest(() => request.abort());
  void request.then(result => {
    if ("data" in result) onPairingSucceeded(context, operation, result.data);
    else
      onPairingFailed(context, operation, errorOf(result.error) ?? new Error("The pairing failed"));
  });
}

/**
 * A pairing ended: stores the key tree, tracks the activation of a first key tree, tells the app
 * before or after the members list is fetched again, then clears the QR code and the digits.
 * `tree` is null when the pairing ended without a key tree to store. When the key ring changed
 * since `operation` started, or the key tree was not stored, the pairing is dropped: the app is
 * told with `onDropped`, and nothing else happens.
 */
export function onPairingSucceeded(
  context: PairingHostContext,
  operation: LedgerSyncOperation,
  tree: KeyRingTreeUpdate | null,
) {
  if (isSupersededPairing(context, operation)) return;
  if (!isLedgerSyncOperationCurrent(context.store.getState(), operation)) {
    dropHostPairing(context, operation);
    return;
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
    if (!isStored) {
      dropHostPairing(context, operation);
      return;
    }
  }
  if (options.notifyPaired === "before-members-refresh") options.onPaired();
  context.dispatch(invalidateLedgerSyncMembers());
  if (options.notifyPaired === "after-members-refresh") options.onPaired();
  context.setUrl(null);
  // The key tree now lives in the key ring slice only, not in the request state too.
  context.resetRequest();
  options.onDigitsCleared();
}

/**
 * A pairing failed: a channel closed after `MIN_TIME_TO_REFRESH` starts a new pairing, a channel
 * closed sooner is dropped, and any other failure goes to the app with its category and a restart.
 * A pairing that the key ring changed since `operation` started is dropped, its failure with it:
 * its restart and its recovery belong to a key ring that is gone, and the app is told with
 * `onDropped`.
 */
export function onPairingFailed(
  context: PairingHostContext,
  operation: LedgerSyncOperation,
  error: Error,
) {
  if (isSupersededPairing(context, operation)) return;
  if (!isLedgerSyncOperationCurrent(context.store.getState(), operation)) {
    dropHostPairing(context, operation);
    return;
  }
  const { options, start: restart } = context.readLatest();
  const category = classifyKeyRingError(error);
  if (category === "pairing-closed") {
    const elapsedMs = error instanceof KeyRingPairingClosedError ? error.elapsedMs : undefined;
    if (elapsedMs !== undefined && elapsedMs >= MIN_TIME_TO_REFRESH) restart();
    return;
  }
  options.onFailure({ category, error, restart });
}
