import { walletSyncUpdate } from "@domain/entity-wallet-sync";
import {
  classifyKeyRingError,
  resetKeyRingState,
  toKeyRingError,
  type KeyRingClient,
  type KeyRingDispatch,
  type KeyRingSession,
  type KeyRingStream,
} from "@features/platform-key-ring";
import type { KeyRingWatchLoopHandle } from "../cloudSync/keyRingWatchConfig";

/** True for an error that says this instance may no longer sync: the state must be reset. */
export function shouldResetOnError(error: Error): boolean {
  const category = classifyKeyRingError(error);
  return category === "not-allowed" || category === "member-removed";
}

/** Clears the key ring state and the saved document. */
export function resetLedgerSyncState(dispatch: KeyRingDispatch): void {
  dispatch(resetKeyRingState());
  dispatch(walletSyncUpdate({ data: null, version: 0 }));
}

/** The error a cycle reports, whatever was thrown: a serialized key ring error keeps its category. */
export function toWalletSyncError(thrown: unknown): Error {
  if (thrown instanceof Error) return thrown;
  const keyRingError = toKeyRingError(thrown);
  if (keyRingError) return keyRingError;
  const message =
    typeof thrown === "object" && thrown !== null && "message" in thrown
      ? String(thrown.message)
      : String(thrown);
  return new Error(message, { cause: thrown });
}

/** The stream to watch, or null while the flag is off or the session is not a member. */
export function openWatchedStream(
  keyRing: KeyRingClient,
  session: KeyRingSession,
  enabled: boolean | undefined,
): KeyRingStream | null {
  return enabled ? keyRing.getStream(session) : null;
}

/** What the loop's error handler shares with the code that starts the loop. */
export type LoopErrorContext = {
  /** The running loop, undefined until `createKeyRingWatchLoop` returns. */
  loop: KeyRingWatchLoopHandle | undefined;
  /** Set when a reset-worthy error came before the loop handle existed. */
  stopRequested: boolean;
};

/** A context for a loop that is about to start. */
export function createLoopErrorContext(): LoopErrorContext {
  return { loop: undefined, stopRequested: false };
}

/**
 * Handles an error the loop reports. An error that says this instance may no longer sync stops
 * the loop first, then resets Ledger Sync, so a response still in flight saves nothing after the
 * reset. Any error is then handed to `setWalletSyncError`.
 */
export function handleLoopError(
  context: LoopErrorContext,
  dispatch: KeyRingDispatch,
  setWalletSyncError: (error: Error) => void,
  thrown: unknown,
): void {
  const error = toWalletSyncError(thrown);
  if (shouldResetOnError(error)) {
    context.stopRequested = true;
    context.loop?.unsubscribe();
    resetLedgerSyncState(dispatch);
  }
  setWalletSyncError(error);
}

/**
 * Records the loop that just started, and stops it at once when a reset was requested while it
 * started: a notification stream can fail before `createKeyRingWatchLoop` returns the handle.
 * Returns the same handle.
 */
export function attachLoop(
  context: LoopErrorContext,
  loop: KeyRingWatchLoopHandle,
): KeyRingWatchLoopHandle {
  context.loop = loop;
  if (context.stopRequested) loop.unsubscribe();
  return loop;
}
