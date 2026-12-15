import { useCallback, useMemo, useState } from "react";
import type {
  AssetManagementProps,
  AssetManagementRowViewProps,
  AssetManagementViewProps,
  HiddenTokenViewProps,
} from "./AssetManagement.types";
import type { AssetManagementLabels } from "./copy/useAssetManagementLabels";
import { useAssetManagementLabels } from "./copy/useAssetManagementLabels";
import { ASSET_MANAGEMENT_ROW_IDS, type AssetManagementRowId } from "./logic/assetManagementRows";
import type { AssetManagementSettingsPort } from "./ports";
import {
  trackAssetManagementToggle,
  trackCryptoAssetSettingChanged,
  trackManageHiddenTokens,
} from "./tracking";
import type { CryptoAsset } from "./types";
import { useAssetManagementSettingsPort } from "./useAssetManagementSettingsPort";

type RowContext = Readonly<{
  port: AssetManagementSettingsPort;
  labels: AssetManagementLabels;
  openHiddenAssets: () => void;
  selectedAsset: CryptoAsset | undefined;
  selectAsset: (assetId: string) => void;
  base: Pick<AssetManagementRowViewProps, "id" | "testID">;
}>;

function unitCode(asset: CryptoAsset, unitId: string): string {
  return asset.units.find(unit => unit.id === unitId)?.code ?? unitId;
}

/** A builder returns null when its row does not show. */
const ROW_BUILDERS: Readonly<
  Record<AssetManagementRowId, (context: RowContext) => AssetManagementRowViewProps | null>
> = {
  hideEmptyTokenAccounts: ({ port: { values, setValue }, labels, base }) => ({
    ...base,
    ...labels.hideEmptyTokenAccounts,
    trailing: {
      type: "toggle",
      value: values.hideEmptyTokenAccounts,
      onToggle: value => {
        trackAssetManagementToggle("hideEmptyTokenAccounts", value);
        setValue({ key: "hideEmptyTokenAccounts", value });
      },
    },
  }),

  filterTokenOperationsZeroAmount: ({ port: { values, setValue }, labels, base }) => ({
    ...base,
    ...labels.filterTokenOperationsZeroAmount,
    trailing: {
      type: "toggle",
      value: values.filterTokenOperationsZeroAmount,
      onToggle: value => {
        trackAssetManagementToggle("filterTokenOperationsZeroAmount", value);
        setValue({ key: "filterTokenOperationsZeroAmount", value });
      },
    },
  }),

  hiddenTokens: ({ labels, openHiddenAssets, base }) => ({
    ...base,
    title: labels.hiddenTokens.title,
    description: labels.hiddenTokens.description,
    trailing: { type: "button", label: labels.hiddenTokens.manage, onSelect: openHiddenAssets },
  }),

  cryptoAssets: ({ port: { cryptoAssets }, labels, selectedAsset, selectAsset, base }) => {
    if (!cryptoAssets?.assets.length) return null;
    return {
      ...base,
      title: labels.cryptoAssets.title,
      description: labels.cryptoAssets.description,
      trailing: {
        type: "select",
        value: selectedAsset?.id ?? "",
        options: cryptoAssets.assets.map(({ id, name, ticker }) => ({
          value: id,
          label: name,
          description: ticker,
        })),
        onSelectOption: selectAsset,
        placeholder: labels.cryptoAssets.placeholder,
        search: {
          placeholder: labels.cryptoAssets.searchPlaceholder,
          emptyLabel: labels.cryptoAssets.empty,
        },
      },
    };
  },

  cryptoAssetConfirmations: ({ port: { cryptoAssets }, labels, selectedAsset, base }) => {
    if (!cryptoAssets || !selectedAsset) return null;
    const { confirmations } = selectedAsset;
    if (!confirmations) return { ...base, title: labels.cryptoAssets.noSettings };
    return {
      ...base,
      title: labels.cryptoAssetConfirmations.title,
      description: labels.cryptoAssetConfirmations.description,
      trailing: {
        type: "stepper",
        value: confirmations.value,
        min: confirmations.min,
        max: confirmations.max,
        decrementLabel: labels.cryptoAssetConfirmations.decrease,
        incrementLabel: labels.cryptoAssetConfirmations.increase,
        onValueChange: value => {
          trackCryptoAssetSettingChanged(
            "confirmations",
            String(value),
            String(confirmations.value),
          );
          cryptoAssets.setConfirmations(selectedAsset.id, value);
        },
      },
    };
  },

  cryptoAssetUnit: ({ port: { cryptoAssets }, labels, selectedAsset, base }) => {
    if (!cryptoAssets || !selectedAsset) return null;
    return {
      ...base,
      ...labels.cryptoAssetUnit,
      trailing: {
        type: "select",
        value: selectedAsset.unitId,
        options: selectedAsset.units.map(({ id, code }) => ({ value: id, label: code })),
        onSelectOption: unitId => {
          trackCryptoAssetSettingChanged(
            "unit",
            unitCode(selectedAsset, unitId),
            unitCode(selectedAsset, selectedAsset.unitId),
          );
          cryptoAssets.setUnit(selectedAsset.id, unitId);
        },
      },
    };
  },
};

export function useAssetManagementViewModel({
  testID,
}: AssetManagementProps): AssetManagementViewProps {
  const port = useAssetManagementSettingsPort();
  const {
    hiddenTokens,
    showToken,
    openHiddenAssets: openHiddenAssetsFromPort,
    onHiddenTokensClosed,
  } = port;
  const labels = useAssetManagementLabels();
  const [isHiddenTokensOpen, setIsHiddenTokensOpen] = useState(false);
  const [selectedAssetId, setSelectedAssetId] = useState<string>();
  const selectedAsset = port.cryptoAssets?.assets.find(asset => asset.id === selectedAssetId);

  const openHiddenAssets = useCallback(() => {
    trackManageHiddenTokens();
    if (openHiddenAssetsFromPort) {
      openHiddenAssetsFromPort();
      return;
    }
    setIsHiddenTokensOpen(true);
  }, [openHiddenAssetsFromPort]);
  const closeHiddenTokens = useCallback(() => {
    setIsHiddenTokensOpen(false);
    onHiddenTokensClosed?.();
  }, [onHiddenTokensClosed]);

  const rows = useMemo(
    () =>
      ASSET_MANAGEMENT_ROW_IDS.flatMap(id => {
        const row = ROW_BUILDERS[id]({
          port,
          labels,
          openHiddenAssets,
          selectedAsset,
          selectAsset: setSelectedAssetId,
          base: { id, testID: `setting-${id}` },
        });
        return row ? [row] : [];
      }),
    [port, labels, openHiddenAssets, selectedAsset],
  );

  const tokens = useMemo<readonly HiddenTokenViewProps[]>(
    () =>
      hiddenTokens.flatMap(group =>
        group.tokens.map(token => ({
          ...token,
          showLabel: labels.hiddenTokens.showToken(token.name),
          onShow: () => showToken(token.id),
          testID: `hidden-token-${token.id}`,
        })),
      ),
    [hiddenTokens, labels, showToken],
  );

  return {
    rows,
    hiddenTokens: {
      isOpen: isHiddenTokensOpen,
      title: labels.hiddenTokens.sheetTitle,
      description: labels.hiddenTokens.sheetDescription,
      emptyLabel: labels.hiddenTokens.empty,
      tokens,
      onClose: closeHiddenTokens,
    },
    testID,
  };
}
