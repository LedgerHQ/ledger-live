import React from "react";
import { SettingsLedgerSyncBanner } from "@features/flow-settings";
import { LedgerSyncActivationDrawerView } from "../LedgerSyncActivationDrawer/LedgerSyncActivationDrawerView";
import type { SettingsLedgerSyncBannerViewModel } from "./useSettingsLedgerSyncBannerViewModel";

export function SettingsLedgerSyncBannerView({
  isVisible,
  isActivationDrawerOpen,
  onPress,
  onCloseActivationDrawer,
}: SettingsLedgerSyncBannerViewModel) {
  const staysMountedUntilFlowEnds = isVisible || isActivationDrawerOpen;

  return (
    <>
      {isVisible && (
        <SettingsLedgerSyncBanner onPress={onPress} testID="settings-ledger-sync-banner" />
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
