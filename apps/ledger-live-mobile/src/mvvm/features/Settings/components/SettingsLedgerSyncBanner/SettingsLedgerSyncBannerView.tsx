import React from "react";
import { SettingsLedgerSyncBanner } from "@features/flow-settings";
import { LedgerSyncActivationDrawerView } from "../LedgerSyncActivationDrawer/LedgerSyncActivationDrawerView";
import type { SettingsLedgerSyncBannerViewModel } from "./useSettingsLedgerSyncBannerViewModel";

export function SettingsLedgerSyncBannerView({
  isVisible,
  isActivationDrawerOpen,
  onActivateLedgerSync,
  onCloseActivationDrawer,
}: SettingsLedgerSyncBannerViewModel) {
  const staysMountedUntilFlowEnds = isVisible || isActivationDrawerOpen;

  return (
    <>
      {isVisible && (
        <SettingsLedgerSyncBanner
          onActivateLedgerSync={onActivateLedgerSync}
          testID="settings-ledger-sync-banner"
        />
      )}
      {staysMountedUntilFlowEnds && (
        <LedgerSyncActivationDrawerView
          isOpen={isActivationDrawerOpen}
          onClose={onCloseActivationDrawer}
        />
      )}
    </>
  );
}
