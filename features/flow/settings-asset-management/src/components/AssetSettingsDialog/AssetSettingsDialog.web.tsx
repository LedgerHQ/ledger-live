import React, { useCallback } from "react";
import { SettingsSheet } from "@features/flow-settings";
import { AssetSettingsForm } from "../AssetSettingsForm/AssetSettingsForm";
import { AssetSettingsList } from "../AssetSettingsList/AssetSettingsList";
import { useAssetSettingsViewModel } from "../../useAssetSettingsViewModel";

type AssetSettingsDialogProps = Readonly<{
  isOpen: boolean;
  onClose: () => void;
  testID?: string;
}>;

export function AssetSettingsDialog({ isOpen, onClose, testID }: AssetSettingsDialogProps) {
  const {
    labels,
    assets,
    selected,
    draft,
    hasInvalidConfirmations,
    canConfirm,
    onSelectAsset,
    onDraftChange,
    onConfirm,
    onDeselect,
  } = useAssetSettingsViewModel();

  const handleClose = useCallback(() => {
    onDeselect();
    onClose();
  }, [onDeselect, onClose]);

  return (
    <SettingsSheet
      isOpen={isOpen}
      title={selected ? labels.sheetTitle(selected.name) : labels.title}
      description={selected ? undefined : labels.listDescription}
      headerDensity="expanded"
      onClose={handleClose}
      testID={testID}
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
      ) : (
        <AssetSettingsList assets={assets} onSelectAsset={onSelectAsset} />
      )}
    </SettingsSheet>
  );
}
