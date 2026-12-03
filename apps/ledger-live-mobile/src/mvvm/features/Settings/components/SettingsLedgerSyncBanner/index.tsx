import React from "react";
import { SettingsLedgerSyncBannerView } from "./SettingsLedgerSyncBannerView";
import { useSettingsLedgerSyncBannerViewModel } from "./useSettingsLedgerSyncBannerViewModel";

/** Ledger Sync activation banner of the new Settings home, until sync is active. */
export function SettingsLedgerSyncBanner() {
  return <SettingsLedgerSyncBannerView {...useSettingsLedgerSyncBannerViewModel()} />;
}
