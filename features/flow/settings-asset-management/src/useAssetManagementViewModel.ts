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
import { trackAssetManagementToggle, trackManageHiddenTokens } from "./tracking";
import { useAssetManagementSettingsPort } from "./useAssetManagementSettingsPort";

type RowContext = Readonly<{
  port: AssetManagementSettingsPort;
  labels: AssetManagementLabels;
  openHiddenAssets: () => void;
  openAssetSettings: () => void;
  base: Pick<AssetManagementRowViewProps, "id" | "testID">;
}>;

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

  cryptoAssets: ({ port: { cryptoAssets }, labels, openAssetSettings, base }) => {
    if (!cryptoAssets?.assets.length) return null;
    return {
      ...base,
      title: labels.assetSettings.title,
      description: labels.assetSettings.description,
      trailing: { type: "chevron", onSelect: openAssetSettings },
    };
  },
};

export function useAssetManagementViewModel({
  testID,
  onOpenAssetSettings,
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
  const [isAssetSettingsOpen, setIsAssetSettingsOpen] = useState(false);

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

  const openAssetSettings = useCallback(() => {
    if (onOpenAssetSettings) onOpenAssetSettings();
    else setIsAssetSettingsOpen(true);
  }, [onOpenAssetSettings]);
  const closeAssetSettings = useCallback(() => setIsAssetSettingsOpen(false), []);

  const rows = useMemo(
    () =>
      ASSET_MANAGEMENT_ROW_IDS.flatMap(id => {
        const row = ROW_BUILDERS[id]({
          port,
          labels,
          openHiddenAssets,
          openAssetSettings,
          base: { id, testID: `setting-${id}` },
        });
        return row ? [row] : [];
      }),
    [port, labels, openHiddenAssets, openAssetSettings],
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
    assetSettings: { isOpen: isAssetSettingsOpen, onClose: closeAssetSettings },
    testID,
  };
}
