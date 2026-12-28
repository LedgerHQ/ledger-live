import React from "react";
import { TrackScreen } from "@shared/analytics-react";
import { SettingsRow, SettingsSection } from "@features/flow-settings";
import type { AssetManagementViewProps } from "./AssetManagement.types";
import { AssetManagementRowIcon } from "./components/AssetManagementRowIcon/AssetManagementRowIcon";
import { AssetSettingsDialog } from "./components/AssetSettingsDialog/AssetSettingsDialog";
import { HiddenTokensSheet } from "./components/HiddenTokensSheet/HiddenTokensSheet";

export function AssetManagementView({
  rows,
  hiddenTokens,
  assetSettings,
  testID,
}: AssetManagementViewProps) {
  return (
    <>
      <TrackScreen category="Settings" name="Asset Management" />
      <SettingsSection testID={testID}>
        {rows.map(({ id, ...row }) => (
          <SettingsRow key={id} {...row} icon={<AssetManagementRowIcon id={id} />} />
        ))}
      </SettingsSection>
      <HiddenTokensSheet sheet={hiddenTokens} />
      <AssetSettingsDialog
        isOpen={assetSettings.isOpen}
        onClose={assetSettings.onClose}
        testID="settings-asset-management-asset-settings"
      />
    </>
  );
}
