import React from "react";
import { LedgerSyncBannerV4 } from "LLD/features/LedgerSyncEntryPoints/components/LedgerSyncBannerV4/LedgerSyncBannerV4";
import type { SettingsLedgerSyncBannerViewModel } from "./useSettingsLedgerSyncBannerViewModel";

export function SettingsLedgerSyncBannerView({
  isVisible,
  onPress,
}: SettingsLedgerSyncBannerViewModel) {
  if (!isVisible) return null;

  return (
    <div data-testid="settings-ledger-sync-banner">
      <LedgerSyncBannerV4 onPress={onPress} />
    </div>
  );
}
