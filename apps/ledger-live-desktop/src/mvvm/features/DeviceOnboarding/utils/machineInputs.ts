import type { MachineInputs } from "@features/flow-settings-debug/web";
import { flagRegistry } from "@shared/feature-flags";

const defaultDeviceOnboardingParams = flagRegistry.deviceOnboarding.parse(undefined).params;

type DeviceOnboardingParams = Partial<{
  offerLedgerSync: boolean;
  connectSeededDevice: boolean;
  connectUnseededDevice: boolean;
}>;

/** The machine inputs that the `deviceOnboarding` flag params set. */
export function toMachineInputs(params: DeviceOnboardingParams | undefined): MachineInputs {
  const merged = { ...defaultDeviceOnboardingParams, ...params };
  return {
    offerSync: merged.offerLedgerSync ?? false,
    connectSeededDevice: merged.connectSeededDevice ?? false,
    connectUnseededDevice: merged.connectUnseededDevice ?? false,
  };
}
