import { useFeature } from "@features/platform-feature-flags";
import { toMachineInputs } from "../utils/machineInputs";

export function useOpensDeviceOnboarding(): boolean {
  const deviceOnboarding = useFeature("deviceOnboarding");
  const { connectSeededDevice, connectUnseededDevice } = toMachineInputs(deviceOnboarding?.params);
  return Boolean(deviceOnboarding?.enabled && (connectSeededDevice || connectUnseededDevice));
}
