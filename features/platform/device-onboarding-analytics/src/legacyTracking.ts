import { track } from "@shared/analytics";
import type { DeviceOnboardingContext } from "@features/platform-device-onboarding";
import { withSource } from "./funnelTracking";
import { toDeviceStartProps } from "./deviceStartProps";

function onboardingTypeOf(context: DeviceOnboardingContext) {
  if (context.onboardedOnEntry === true) return { "onboarding type": "seeded device" };
  if (context.onboardedOnEntry === false) return { "onboarding type": "unseeded device" };
  return {};
}

/** The device goes to the legacy onboarding: its firmware or model is not driven by this flow. */
export function trackLegacyFallback(context: DeviceOnboardingContext): void {
  track(
    "onboarding_legacy_fallback",
    withSource({
      sourceFlow: "onboarding",
      deviceType: context.deviceModelId,
      ...onboardingTypeOf(context),
      ...toDeviceStartProps(context),
    }),
  );
}
