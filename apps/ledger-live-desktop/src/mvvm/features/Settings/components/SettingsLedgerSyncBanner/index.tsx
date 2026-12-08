import React from "react";
import { SettingsLedgerSyncBanner as SettingsLedgerSyncBannerView } from "@features/flow-settings";
import { useSettingsLedgerSyncBannerViewModel } from "./useSettingsLedgerSyncBannerViewModel";

/** Ledger Sync activation banner at the top of the General page, until sync is active. */
export function SettingsLedgerSyncBanner() {
  const { isVisible, onActivateLedgerSync } = useSettingsLedgerSyncBannerViewModel();
  return isVisible ? (
    <SettingsLedgerSyncBannerView
      onActivateLedgerSync={onActivateLedgerSync}
      testID="settings-ledger-sync-banner"
    />
  ) : null;
}
