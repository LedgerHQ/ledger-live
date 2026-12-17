import { useFeature } from "@features/platform-feature-flags";
import { toMachineInputs } from "../utils/machineInputs";

export function useOpensDeviceOnboarding(): boolean {
  const deviceOnboarding = useFeature("deviceOnboarding");
  const { connectSeededDevice } = toMachineInputs(deviceOnboarding?.params);
  // Seeded only: the end of an unseeded setup is not built on desktop yet.
  return Boolean(deviceOnboarding?.enabled && connectSeededDevice);
}
