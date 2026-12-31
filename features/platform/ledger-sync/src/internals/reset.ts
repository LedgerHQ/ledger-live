import {
  acceptKeyRingResult,
  resetKeyRingState,
  type KeyRingSession,
} from "@features/platform-key-ring";
import { dropLedgerSyncMembers } from "./api";
import type { LedgerSyncDispatch } from "./store";

/**
 * Resets the key ring and forgets the members cache. With `runSession`, only while the key ring
 * still has the member of that session: a run that a reset or a new member key left behind
 * resets nothing. Returns whether it was reset.
 */
export function resetLedgerSyncKeyRing(
  dispatch: LedgerSyncDispatch,
  runSession?: KeyRingSession,
): boolean {
  if (runSession === undefined) {
    dispatch(resetKeyRingState());
  } else if (!dispatch(acceptKeyRingResult(resetKeyRingState(), runSession))) {
    return false;
  }
  dispatch(dropLedgerSyncMembers());
  return true;
}
