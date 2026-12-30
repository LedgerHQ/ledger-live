import type { ReadOnlyModeExitSource } from "@features/platform-device-onboarding-analytics";
import type { SourceFlow } from "@ledgerhq/live-dmk-shared";

/**
 * Maps the device intent source flow to the read-only mode exit source.
 * Returns `null` when the connection must not leave read-only mode: debug tools and the onboarding flow.
 */
export function mapSourceFlowToReadOnlyModeExitSource(
  sourceFlow: SourceFlow,
  isOnboardingFlow = false,
): ReadOnlyModeExitSource | null {
  if (sourceFlow === "debug" || sourceFlow === "onboarding") {
    return null;
  }
  if (isOnboardingFlow) {
    return "sync_onboarding";
  }
  if (sourceFlow === "ledger_sync") {
    return "wallet_sync";
  }
  return "device_connection";
}
