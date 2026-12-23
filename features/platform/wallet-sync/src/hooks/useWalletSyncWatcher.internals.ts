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

export type LoopErrorContext = {
  loop: KeyRingWatchLoopHandle | undefined;
  stopRequested: boolean;
};

export function createLoopErrorContext(): LoopErrorContext {
  return { loop: undefined, stopRequested: false };
}

/** Stops the loop before resetting Ledger Sync on a reset-worthy error, then reports it. */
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

/** Records the started loop, and stops it when a reset came before its handle existed. */
export function attachLoop(
  context: LoopErrorContext,
  loop: KeyRingWatchLoopHandle,
): KeyRingWatchLoopHandle {
  context.loop = loop;
  if (context.stopRequested) loop.unsubscribe();
  return loop;
}
