import { useState } from "react";
import { deviceLockedState } from "../logic/deviceLocked";
import { readingState } from "../logic/heldScreen";

export function useStartupLock(state: string | null, error: string | null): boolean {
  const [wasLocked, setWasLocked] = useState(false);
  const locked =
    state === deviceLockedState ||
    (wasLocked &&
      (state === readingState || state === "deviceBusy" || state === "awaitingSession"));
  if (locked !== wasLocked) setWasLocked(locked);

  return state === "awaitingSession" && error === null && locked;
}
