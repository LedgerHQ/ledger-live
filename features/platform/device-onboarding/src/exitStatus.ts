import type { DeviceOnboardingContext, DeviceOnboardingExitReason } from "./types";

type DeferralOptions = Readonly<{
  /** The host shows the Ledger Sync offer of a seeded device itself, so it takes that exit too. */
  defersSyncOffer?: boolean;
}>;

/** A completed unseeded run leaves the exit to the host: the sync offer follows it. */
export function isExitDeferredToHost(
  reason: DeviceOnboardingExitReason,
  context: Pick<DeviceOnboardingContext, "onboardedOnEntry">,
  { defersSyncOffer = false }: DeferralOptions = {},
): boolean {
  if (defersSyncOffer && reason === "offerLedgerSync") return true;
  return context.onboardedOnEntry === false && reason === "completed";
}
