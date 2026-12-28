import React from "react";
import { Box, Text } from "@ledgerhq/lumen-ui-rnative";
import { TrackScreen } from "@shared/analytics-react";
import { SettingsSheet } from "@features/flow-settings";
import { AssetSettingsForm } from "./components/AssetSettingsForm/AssetSettingsForm";
import { AssetSettingsList } from "./components/AssetSettingsList/AssetSettingsList";
import { useAssetSettingsViewModel } from "./useAssetSettingsViewModel";

type AssetSettingsScreenProps = Readonly<{ testID?: string }>;

export function AssetSettingsScreen({ testID }: AssetSettingsScreenProps) {
  const {
    labels,
    assets,
    selected,
    draft,
    sheetTitle,
    hasInvalidConfirmations,
    canConfirm,
    onSelectAsset,
    onDraftChange,
    onConfirm,
    onDeselect,
  } = useAssetSettingsViewModel();

  return (
    <>
      <TrackScreen category="Settings" name="Asset Management" />
      <Box lx={{ gap: "s12", paddingTop: "s16" }} testID={testID}>
        <Text typography="body2" lx={{ color: "muted" }}>
          {labels.listDescription}
        </Text>
        <AssetSettingsList assets={assets} onSelectAsset={onSelectAsset} />
      </Box>
      <SettingsSheet
        isOpen={selected !== undefined}
        title={sheetTitle}
        onClose={onDeselect}
        testID="settings-asset-settings-sheet"
      >
        {selected && draft ? (
          <AssetSettingsForm
            labels={labels}
            asset={selected}
            draft={draft}
            hasInvalidConfirmations={hasInvalidConfirmations}
            canConfirm={canConfirm}
            onDraftChange={onDraftChange}
            onConfirm={onConfirm}
          />
        ) : null}
      </SettingsSheet>
    </>
  );
}
