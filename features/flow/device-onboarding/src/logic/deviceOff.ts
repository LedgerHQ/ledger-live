import { asChecksState } from "@features/platform-device-onboarding";
import { isHoldingLockedScreen, readingState, type HeldState } from "./heldState";

const statesBeforeChecksResume = new Set([
  "awaitingSessionAfterFirmwareUpdate",
  readingState,
  "routing",
]);

export function isResumingChecks({
  machineState,
  onboardedOnEntry,
  returningFromFirmwareUpdate,
  heldBackUpdatePending = false,
}: Readonly<{
  machineState: string | null;
  onboardedOnEntry: boolean | null;
  returningFromFirmwareUpdate: boolean;
  /** A device set up in this run comes back from its held-back update like a seeded one. */
  heldBackUpdatePending?: boolean;
}>): boolean {
  return (
    returningFromFirmwareUpdate &&
    (onboardedOnEntry === true || heldBackUpdatePending) &&
    machineState !== null &&
    statesBeforeChecksResume.has(machineState)
  );
}

export function isDeviceOffWhileHeld({
  machineState,
  held,
  onboardedOnEntry,
  hasLiveDevice,
  returningFromFirmwareUpdate,
  heldBackUpdatePending = false,
}: Readonly<{
  machineState: string | null;
  held: HeldState | null;
  onboardedOnEntry: boolean | null;
  hasLiveDevice: boolean;
  returningFromFirmwareUpdate: boolean;
  /** A device set up in this run, whose held-back update now shows as the last setup step. */
  heldBackUpdatePending?: boolean;
}>): boolean {
  const heldMachineState = held?.state ?? null;
  const holdsStartupLock = isHoldingLockedScreen(heldMachineState, held);
  const holdsChecks =
    holdsStartupLock ||
    asChecksState(heldMachineState)?.startsWith("checks.") === true ||
    isResumingChecks({
      machineState: heldMachineState,
      onboardedOnEntry,
      returningFromFirmwareUpdate,
      heldBackUpdatePending,
    });
  return (
    machineState === "awaitingSession" &&
    holdsChecks &&
    (onboardedOnEntry !== false || heldBackUpdatePending) &&
    hasLiveDevice
  );
}
