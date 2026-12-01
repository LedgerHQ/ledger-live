import type { DeviceOnboardingContext, DeviceOnboardingExitReason } from "../types";

/** A completed unseeded run leaves the exit to the host: the sync offer follows it. */
export function isExitDeferredToHost(
  reason: DeviceOnboardingExitReason,
  context: Pick<DeviceOnboardingContext, "onboardedOnEntry">,
): boolean {
  return context.onboardedOnEntry === false && reason === "completed";
}
