import { useWalletFeaturesConfig } from "@features/platform-feature-flags";
import { NANO_ONBOARDING_ROUTE } from "../utils/routes";
import { useDeviceOnboardingEntryRoute } from "./useDeviceOnboardingEntryRoute";

export function useLaunchOnboardingRoute(): string {
  const { shouldUseLazyOnboarding } = useWalletFeaturesConfig("desktop");
  return useDeviceOnboardingEntryRoute(
    shouldUseLazyOnboarding ? NANO_ONBOARDING_ROUTE : "/onboarding",
  );
}
