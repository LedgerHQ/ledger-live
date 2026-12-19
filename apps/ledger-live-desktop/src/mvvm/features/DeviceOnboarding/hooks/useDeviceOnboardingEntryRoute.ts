import { useFeature } from "@features/platform-feature-flags";
import { toMachineInputs } from "../utils/machineInputs";
import { DEVICE_ONBOARDING_CONNECT_ROUTE, NANO_ONBOARDING_ROUTE } from "../utils/routes";
import { useOpensDeviceOnboarding } from "./useOpensDeviceOnboarding";

export function useDeviceOnboardingEntryRoute(fallback: string = NANO_ONBOARDING_ROUTE): string {
  return useOpensDeviceOnboarding() ? DEVICE_ONBOARDING_CONNECT_ROUTE : fallback;
}

export function useUnseededDeviceOnboardingEntryRoute(): string | null {
  const feature = useFeature("deviceOnboarding");
  return feature?.enabled && toMachineInputs(feature.params).connectUnseededDevice
    ? DEVICE_ONBOARDING_CONNECT_ROUTE
    : null;
}
