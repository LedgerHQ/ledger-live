import { track } from "@shared/analytics";

/** The Ledger Sync lifecycle events. Page views and button clicks stay in each app. */
export const LedgerSyncAnalyticsEvent = Object.freeze({
  activated: "ledgersync_activated",
  deactivated: "ledgersync_deactivated",
  rejectedOnDevice: "ledgersync_rejected_on_device",
} as const);

/** Tracks that this instance left Ledger Sync. */
export function trackLedgerSyncDeactivated(): void {
  void track(LedgerSyncAnalyticsEvent.deactivated);
}
