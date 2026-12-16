import { useCallback, useMemo, useState } from "react";
import {
  useAssetManagementLabels,
  type AssetManagementLabels,
} from "./copy/useAssetManagementLabels";
import {
  changesOf,
  draftOf,
  isDraftValid,
  type AssetSettingsDraft,
} from "./logic/assetSettingsDraft";
import { trackCryptoAssetSettingChanged } from "./tracking";
import type { CryptoAsset } from "./types";
import { useAssetManagementSettingsPort } from "./useAssetManagementSettingsPort";

export type AssetSettingsViewProps = Readonly<{
  labels: AssetManagementLabels["assetSettings"];
  assets: readonly CryptoAsset[];
  selected?: CryptoAsset;
  draft?: AssetSettingsDraft;
  /** Title for the asset settings sheet; retains the last selected asset's title during close. */
  sheetTitle: string;
  confirmationsRange?: Readonly<{ min: number; max: number }>;
  hasInvalidConfirmations: boolean;
  canConfirm: boolean;
  onSelectAsset: (assetId: string) => void;
  onDraftChange: (patch: Partial<AssetSettingsDraft>) => void;
  onConfirm: () => void;
  onDeselect: () => void;
}>;

type SelectionState = Readonly<{
  assetId: string;
  draft: AssetSettingsDraft;
}>;

const NO_ASSETS: readonly CryptoAsset[] = [];

const unitCode = (asset: CryptoAsset, unitId: string): string =>
  asset.units.find(unit => unit.id === unitId)?.code ?? unitId;

export function useAssetSettingsViewModel(): AssetSettingsViewProps {
  const port = useAssetManagementSettingsPort();
  const labels = useAssetManagementLabels().assetSettings;
  const cryptoAssets = port.cryptoAssets;
  const assets = cryptoAssets?.assets ?? NO_ASSETS;

  const [selection, setSelection] = useState<SelectionState>();
  const [lastSelectedName, setLastSelectedName] = useState<string>();

  const selected = selection ? assets.find(asset => asset.id === selection.assetId) : undefined;
  const draft = selected ? selection?.draft : undefined;
  const sheetTitle = selected
    ? labels.sheetTitle(selected.name)
    : lastSelectedName
      ? labels.sheetTitle(lastSelectedName)
      : labels.title;

  const onSelectAsset = useCallback(
    (assetId: string) => {
      const asset = assets.find(candidate => candidate.id === assetId);
      if (!asset) return;
      setSelection({ assetId: asset.id, draft: draftOf(asset) });
      setLastSelectedName(asset.name);
    },
    [assets],
  );

  const onDeselect = useCallback(() => {
    setSelection(undefined);
  }, []);

  const onDraftChange = useCallback((patch: Partial<AssetSettingsDraft>) => {
    setSelection(prev => (prev ? { ...prev, draft: { ...prev.draft, ...patch } } : prev));
  }, []);

  const canConfirm = selected && draft ? isDraftValid(selected, draft) : false;

  const onConfirm = useCallback(() => {
    if (!selected || !draft || !isDraftValid(selected, draft)) return;
    const changes = changesOf(selected, draft);
    if (changes.confirmations !== undefined) {
      trackCryptoAssetSettingChanged(
        "confirmations",
        String(changes.confirmations),
        String(selected.confirmations?.value),
      );
      cryptoAssets?.setConfirmations(selected.id, changes.confirmations);
    }
    if (changes.unitId !== undefined) {
      trackCryptoAssetSettingChanged(
        "unit",
        unitCode(selected, changes.unitId),
        unitCode(selected, selected.unitId),
      );
      cryptoAssets?.setUnit(selected.id, changes.unitId);
    }
    onDeselect();
  }, [selected, draft, cryptoAssets, onDeselect]);

  return useMemo(
    () => ({
      labels,
      assets,
      selected,
      draft,
      sheetTitle,
      confirmationsRange: selected?.confirmations && {
        min: selected.confirmations.min,
        max: selected.confirmations.max,
      },
      hasInvalidConfirmations: selected !== undefined && !canConfirm,
      canConfirm,
      onSelectAsset,
      onDraftChange,
      onConfirm,
      onDeselect,
    }),
    [
      labels,
      assets,
      selected,
      draft,
      sheetTitle,
      canConfirm,
      onSelectAsset,
      onDraftChange,
      onConfirm,
      onDeselect,
    ],
  );
}
