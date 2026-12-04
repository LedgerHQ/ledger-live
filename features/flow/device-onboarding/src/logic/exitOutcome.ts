import {
  requiresLegacyFlow,
  type DeviceOnboardingContext,
  type DeviceOnboardingExitReason,
} from "@features/platform-device-onboarding";
import { isCurrentSessionGenuine } from "./genuineSession";

function firmwareNeedsLegacyFlow(context: DeviceOnboardingContext): boolean {
  return (
    context.isOnboarded === true &&
    (context.firmwareVersion === null ||
      requiresLegacyFlow({
        currentVersion: context.firmwareVersion,
        deviceModelId: context.deviceModelId,
        isOnboarded: true,
      }))
  );
}

/** How the funnel ends for each exit. `exitActions` and the tracking both read it. */
export type ExitOutcome = "done" | "aborted" | "syncOffer" | "legacy";

export function exitOutcome(
  reason: DeviceOnboardingExitReason,
  context: DeviceOnboardingContext,
): ExitOutcome {
  const genuine = isCurrentSessionGenuine(context);
  switch (reason) {
    case "completed":
      return "done";
    case "offerLedgerSync":
      return "syncOffer";
    case "resumeFirmwareUpdate":
      return "aborted";
    case "userQuit":
      return genuine ? "done" : "aborted";
    case "legacyFallback":
      if (context.isOnboarded !== true) return "legacy";
      // The host cannot run seeded checks: the old seeded checks take over, whatever the verdict.
      if (context.onboardedOnEntry === true && !context.connectSeededDevice) return "legacy";
      if (genuine) return "done";
      return firmwareNeedsLegacyFlow(context) ? "legacy" : "aborted";
  }
}
