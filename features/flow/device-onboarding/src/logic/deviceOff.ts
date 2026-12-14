import { asChecksState } from "@features/platform-device-onboarding";
import { isResumingChecks } from "./funnelPhase";
import { isHoldingLockedScreen, type HeldState } from "./heldScreen";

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
