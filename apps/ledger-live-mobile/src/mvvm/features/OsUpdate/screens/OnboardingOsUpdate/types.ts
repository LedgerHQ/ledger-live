import type { OsUpdateFlowMode, OsUpdateOnboarding } from "@features/flow-device-os-update";
import type { Device } from "@ledgerhq/live-common/hw/actions/types";
import type { UpdateStep } from "~/screens/FirmwareUpdate";

type CommonParams = Readonly<{
  device: Device;
  onBackFromUpdate: (updateState: UpdateStep) => void;
}>;

export type SyncOnboardingOsUpdateParams = CommonParams & {
  mode?: OsUpdateFlowMode;
  onboarding?: never;
};

export type DeviceOnboardingOsUpdateParams = CommonParams & {
  mode?: never;
  onboarding: OsUpdateOnboarding;
};

export type OnboardingOsUpdateParams =
  | SyncOnboardingOsUpdateParams
  | DeviceOnboardingOsUpdateParams;
