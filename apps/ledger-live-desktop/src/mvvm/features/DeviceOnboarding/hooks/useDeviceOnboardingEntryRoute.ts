import { DEVICE_ONBOARDING_CONNECT_ROUTE, NANO_ONBOARDING_ROUTE } from "../utils/routes";
import { useOpensDeviceOnboarding } from "./useOpensDeviceOnboarding";

export function useDeviceOnboardingEntryRoute(fallback: string = NANO_ONBOARDING_ROUTE): string {
  return useOpensDeviceOnboarding() ? DEVICE_ONBOARDING_CONNECT_ROUTE : fallback;
}
