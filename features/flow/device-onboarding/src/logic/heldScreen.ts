import { deviceLockedState } from "./deviceLocked";

export const readingState = "readingState";

export type HeldState = Readonly<{ state: string; afterLock: boolean }>;

export function isHoldingLockedScreen(machineState: string | null, held: HeldState | null) {
  return (
    machineState === deviceLockedState ||
    (machineState === readingState && held?.afterLock === true)
  );
}

export function nextHeldState(
  held: HeldState | null,
  machineState: string | null,
  holding: boolean,
  holdsScreen: boolean,
): HeldState | null {
  if (machineState === null) return null;
  if (machineState === "deviceBusy") return held?.afterLock ? held : null;
  if (holding) {
    return held?.afterLock ? held : { state: held?.state ?? machineState, afterLock: true };
  }
  if (!holdsScreen) return null;
  return held?.state === machineState && !held.afterLock
    ? held
    : { state: machineState, afterLock: false };
}
