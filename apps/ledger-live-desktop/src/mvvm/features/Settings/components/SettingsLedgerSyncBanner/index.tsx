import React from "react";
import { SettingsLedgerSyncBannerView } from "./SettingsLedgerSyncBannerView";
import { useSettingsLedgerSyncBannerViewModel } from "./useSettingsLedgerSyncBannerViewModel";

/** Ledger Sync activation banner at the top of the new General page, until sync is active. */
export function SettingsLedgerSyncBanner() {
  return <SettingsLedgerSyncBannerView {...useSettingsLedgerSyncBannerViewModel()} />;
}
