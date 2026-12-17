import React from "react";
import { Box } from "@ledgerhq/lumen-ui-rnative";
import { AssetSettingsScreen } from "@features/flow-settings-asset-management/native";
import { SettingsScrollView } from "@features/flow-settings/native";
import { MobileSettingsPortProvider } from "../MobileSettingsPortProvider";

export function SettingsAssetSettingsScreen() {
  return (
    <MobileSettingsPortProvider>
      <SettingsScrollView testID="settings-asset-settings">
        <Box lx={{ paddingHorizontal: "s8" }}>
          <AssetSettingsScreen testID="settings-asset-settings-content" />
        </Box>
      </SettingsScrollView>
    </MobileSettingsPortProvider>
  );
}
