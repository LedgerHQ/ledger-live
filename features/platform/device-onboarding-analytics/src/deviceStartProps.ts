import type { DeviceOnboardingContext } from "@features/platform-device-onboarding";
import { yesNo } from "./internals/yesNo";

export type DeviceStartProps = Readonly<Record<string, string | null>>;

function yesNoOrNull(value: boolean | null | undefined): string | null {
  return typeof value === "boolean" ? yesNo(value) : null;
}

function onlyKnown(known: Record<string, string | null | undefined>): DeviceStartProps {
  const entries = Object.entries(known).filter(
    (entry): entry is [string, string] => typeof entry[1] === "string" && entry[1] !== "",
  );
  return Object.fromEntries(entries);
}

export type FirmwareOffer = Readonly<{
  currentVersion: string | null;
  availableVersion: string | null;
  mcuUpdateRequired?: boolean;
}>;

/** The firmware the device runs and the one it is offered. A value that is not known is left out. */
export function firmwareOfferProps(offer: FirmwareOffer): DeviceStartProps {
  return onlyKnown({
    deviceVersion: offer.currentVersion,
    available_firmware_version: offer.availableVersion,
    mcu_update_required: yesNoOrNull(offer.mcuUpdateRequired),
  });
}

type DmkModelId = `${DeviceOnboardingContext["deviceModelId"]}`;

/** The app-wide `modelId` uses the Ledger Wallet model names, not the DMK ones. */
const walletModelIds: Record<DmkModelId, string> = {
  nanoS: "nanoS",
  nanoSP: "nanoSP",
  nanoX: "nanoX",
  stax: "stax",
  flex: "europa",
  apexp: "apex",
};

export function contextFirmwareOfferProps(context: DeviceOnboardingContext): DeviceStartProps {
  const firmware = context.firmware;
  const offered = firmware?.kind === "offered" ? firmware.update : null;
  return {
    ...onlyKnown({ modelId: walletModelIds[context.deviceModelId] }),
    ...firmwareOfferProps({
      currentVersion: context.firmwareVersion,
      availableVersion: offered?.finalFirmware.version ?? null,
      mcuUpdateRequired: offered?.mcuUpdateRequired,
    }),
    // Sent even when unknown: otherwise the app fills it with the last saved device's version.
    deviceVersion: context.firmwareVersion || null,
  };
}

/** What the machine knows of the device when the onboarding starts. A value it does not know yet is left out. */
export function toDeviceStartProps(context: DeviceOnboardingContext): DeviceStartProps {
  const device = context.lastDeviceState;
  return {
    ...contextFirmwareOfferProps(context),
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
