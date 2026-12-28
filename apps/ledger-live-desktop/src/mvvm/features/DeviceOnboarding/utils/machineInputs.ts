import type { MachineInputs } from "@features/platform-device-onboarding";
import { flagRegistry } from "@shared/feature-flags";

const defaultDeviceOnboardingParams = flagRegistry.deviceOnboarding.parse(undefined).params;

type DeviceOnboardingParams = Partial<{
  offerLedgerSync: boolean;
  connectSeededDevice: boolean;
  connectUnseededDevice: boolean;
}>;

export function toMachineInputs(params: DeviceOnboardingParams | undefined): MachineInputs {
  const merged = { ...defaultDeviceOnboardingParams, ...params };
  return {
    offerSync: merged.offerLedgerSync ?? false,
    connectSeededDevice: merged.connectSeededDevice ?? false,
    connectUnseededDevice: merged.connectUnseededDevice ?? false,
  };
}
