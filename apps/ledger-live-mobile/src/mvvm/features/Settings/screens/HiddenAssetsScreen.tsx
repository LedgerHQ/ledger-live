import React from "react";
import { Box } from "@ledgerhq/lumen-ui-rnative";
import { SettingsScrollView } from "@features/flow-settings/native";
import { HiddenAssets } from "@features/flow-settings-asset-management/native";
import { MobileSettingsPortProvider } from "../MobileSettingsPortProvider";

export function HiddenAssetsScreen() {
  return (
    <SettingsScrollView testID="settings-hidden-assets-screen">
      <Box lx={{ paddingHorizontal: "s8" }}>
        <MobileSettingsPortProvider>
          <HiddenAssets testID="settings-asset-management-hidden-tokens" />
        </MobileSettingsPortProvider>
      </Box>
    </SettingsScrollView>
  );
}
