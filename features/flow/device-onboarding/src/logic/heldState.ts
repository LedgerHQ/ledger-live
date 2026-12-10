export const deviceLockedState = "deviceLocked";
export const readingState = "readingState";

export type HeldState = Readonly<{ state: string; afterLock: boolean }>;

export function isHoldingLockedScreen(
  machineState: string | null,
  held: HeldState | null,
): boolean {
  return (
    machineState === deviceLockedState ||
    (machineState === readingState && held?.afterLock === true)
  );
}

export const startupLockHeldState: HeldState = { state: deviceLockedState, afterLock: true };

/**
 * The pairing screen keeps the startup lock until the machine leaves the pairing states,
 * so the funnel it reveals on `awaitingSession` still knows the device was locked.
 */
export function nextStartupLockHold(
  held: HeldState | null,
  machineState: string | null,
): HeldState | null {
  if (machineState === deviceLockedState) return startupLockHeldState;
  if (machineState === readingState || machineState === "awaitingSession") return held;
  return null;
}

export function nextHeldState(
  held: HeldState | null,
  machineState: string | null,
  holding: boolean,
  holdsScreen: boolean,
): HeldState | null {
  if (machineState === null) return null;
  if (holding) {
    return held?.afterLock ? held : { state: held?.state ?? machineState, afterLock: true };
  }
  if (!holdsScreen) return null;
  return held?.state === machineState && !held.afterLock
    ? held
    : { state: machineState, afterLock: false };
}
