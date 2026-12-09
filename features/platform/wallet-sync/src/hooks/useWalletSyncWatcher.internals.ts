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
  return enabled ? keyRing.openStream(session) : null;
}
