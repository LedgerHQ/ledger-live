import type { DeviceOnboardingContext, DeviceOnboardingExitReason } from "./types";

/** An unseeded run that completed and a seeded run that offers Ledger Sync leave the exit to the host: the sync offer follows it. */
export function isExitDeferredToHost(
  reason: DeviceOnboardingExitReason,
  context: Pick<DeviceOnboardingContext, "onboardedOnEntry">,
): boolean {
  if (reason === "offerLedgerSync") return true;
  return context.onboardedOnEntry === false && reason === "completed";
}
