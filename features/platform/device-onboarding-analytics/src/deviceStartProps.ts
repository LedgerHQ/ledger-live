import type { DeviceOnboardingContext } from "@features/platform-device-onboarding";
import { yesNo } from "./internals/yesNo";

export type DeviceStartProps = Readonly<Record<string, string>>;

function yesNoOrNull(value: boolean | null | undefined): string | null {
  return typeof value === "boolean" ? yesNo(value) : null;
}

/** What the machine knows of the device when the onboarding starts. A value it does not know yet is left out. */
export function toDeviceStartProps(context: DeviceOnboardingContext): DeviceStartProps {
  const device = context.lastDeviceState;
  const firmware = context.firmware;
  const known: Record<string, string | null | undefined> = {
    deviceVersion: context.firmwareVersion,
    is_onboarded: yesNoOrNull(context.isOnboarded),
    onboarded_on_entry: yesNoOrNull(context.onboardedOnEntry),
    device_in_recovery_mode: yesNoOrNull(device?.isInRecoveryMode),
    device_manager_allowed: yesNoOrNull(device?.managerAllowed),
    device_onboarding_step: device?.currentOnboardingStep,
    recovery_key_status: device?.recoveryKeyStatus,
    setup_step: context.currentSetupStep,
    firmware_check: firmware?.kind,
    available_firmware_version:
      firmware?.kind === "offered" ? firmware.update.finalFirmware.version : null,
    returning_from_firmware_update: yesNoOrNull(context.returningFromFirmwareUpdate),
    update_after_setup: yesNoOrNull(context.updateAfterSetup),
  };
  const entries = Object.entries(known).filter(
    (entry): entry is [string, string] => typeof entry[1] === "string" && entry[1] !== "",
  );
  return Object.fromEntries(entries);
}
