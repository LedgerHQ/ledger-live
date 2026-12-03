import React from "react";
import { Box } from "@ledgerhq/lumen-ui-rnative";
import LedgerSyncBannerV4 from "LLM/features/LedgerSyncEntryPoint/components/LedgerSyncBannerV4";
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
        <Box
          lx={{ paddingHorizontal: "s8", marginBottom: "s8" }}
          testID="settings-ledger-sync-banner"
        >
          <LedgerSyncBannerV4 onPress={onPress} />
        </Box>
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
