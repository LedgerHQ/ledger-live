import type { DeviceOnboardingContext, FirmwareCheck } from "@features/platform-device-onboarding";
import { deviceVersionProps } from "./funnelTracking";
import { yesNo } from "./internals/yesNo";

export type DeviceStartProps = Readonly<Record<string, string>>;

function yesNoOrNull(value: boolean | null | undefined): string | null {
  return typeof value === "boolean" ? yesNo(value) : null;
}

function onlyKnown(known: Record<string, string | null | undefined>): DeviceStartProps {
  const entries = Object.entries(known).filter(
    (entry): entry is [string, string] => typeof entry[1] === "string" && entry[1] !== "",
  );
  return Object.fromEntries(entries);
}

/**
 * The firmware the device is offered. It reads only the firmware check, so its result keeps the
 * same value between device polls.
 */
export function firmwareOfferProps(firmware: FirmwareCheck | null): DeviceStartProps {
  const offered = firmware?.kind === "offered" ? firmware.update : null;
  return onlyKnown({
    available_firmware_version: offered?.finalFirmware.version,
    mcu_update_required: yesNoOrNull(offered?.mcuUpdateRequired),
  });
}

/** What the machine knows of the device when the onboarding starts. A value it does not know yet is left out. */
export function toDeviceStartProps(context: DeviceOnboardingContext): DeviceStartProps {
  const device = context.lastDeviceState;
  return {
    ...deviceVersionProps(context),
    ...firmwareOfferProps(context.firmware),
    ...onlyKnown({
      is_onboarded: context.onboardedOnEntry === null ? null : yesNoOrNull(context.isOnboarded),
      onboarded_on_entry: yesNoOrNull(context.onboardedOnEntry),
      device_in_recovery_mode: yesNoOrNull(device?.isInRecoveryMode),
      device_manager_allowed: yesNoOrNull(device?.managerAllowed),
      device_onboarding_step: device?.currentOnboardingStep,
      recovery_key_status: device?.recoveryKeyStatus,
      setup_step: context.currentSetupStep,
      firmware_check: context.firmware?.kind,
      returning_from_firmware_update: yesNoOrNull(context.returningFromFirmwareUpdate),
      update_after_setup: yesNoOrNull(context.updateAfterSetup),
    }),
  };
}
