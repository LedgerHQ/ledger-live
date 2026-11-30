import { asChecksState } from "@features/platform-device-onboarding";
import { isResumingChecks } from "./funnelPhase";

export function isDeviceOffDuringChecks({
  machineState,
  heldMachineState,
  onboardedOnEntry,
  hasLiveDevice,
  returningFromFirmwareUpdate,
  heldBackUpdatePending = false,
}: Readonly<{
  machineState: string | null;
  heldMachineState: string | null;
  onboardedOnEntry: boolean | null;
  hasLiveDevice: boolean;
  returningFromFirmwareUpdate: boolean;
  /** A device set up in this run, whose held-back update now shows as the last setup step. */
  heldBackUpdatePending?: boolean;
}>): boolean {
  const holdsChecks =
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
