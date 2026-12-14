import { useMemo } from "react";
import { useTranslation } from "@shared/i18n";

type RowLabels = Readonly<{ title: string; description: string }>;

export type AssetManagementLabels = Readonly<{
  hideEmptyTokenAccounts: RowLabels;
  filterTokenOperationsZeroAmount: RowLabels;
  hiddenTokens: RowLabels &
    Readonly<{
      manage: string;
      sheetTitle: string;
      sheetDescription: string;
      empty: string;
      showToken: (tokenName: string) => string;
    }>;
  cryptoAssets: RowLabels &
    Readonly<{ placeholder: string; searchPlaceholder: string; empty: string; noSettings: string }>;
  cryptoAssetConfirmations: RowLabels & Readonly<{ decrease: string; increase: string }>;
  cryptoAssetUnit: RowLabels;
}>;

export function useAssetManagementLabels(): AssetManagementLabels {
  const { t } = useTranslation();

  return useMemo(
    () => ({
      hideEmptyTokenAccounts: {
        title: t("settings.assetManagement.hideEmptyTokenAccounts.title"),
        description: t("settings.assetManagement.hideEmptyTokenAccounts.description"),
      },
      filterTokenOperationsZeroAmount: {
        title: t("settings.assetManagement.filterTokenOperationsZeroAmount.title"),
        description: t("settings.assetManagement.filterTokenOperationsZeroAmount.description"),
      },
      hiddenTokens: {
        title: t("settings.assetManagement.hiddenTokens.title"),
        description: t("settings.assetManagement.hiddenTokens.description"),
        manage: t("settings.assetManagement.hiddenTokens.manage"),
        sheetTitle: t("settings.assetManagement.hiddenTokens.sheetTitle"),
        sheetDescription: t("settings.assetManagement.hiddenTokens.sheetDescription"),
        empty: t("settings.assetManagement.hiddenTokens.empty"),
        showToken: (tokenName: string) =>
          t("settings.assetManagement.hiddenTokens.showToken", { token: tokenName }),
      },
      cryptoAssets: {
        title: t("settings.assetManagement.cryptoAssets.title"),
        description: t("settings.assetManagement.cryptoAssets.description"),
        placeholder: t("settings.assetManagement.cryptoAssets.placeholder"),
        searchPlaceholder: t("settings.assetManagement.cryptoAssets.searchPlaceholder"),
        empty: t("settings.assetManagement.cryptoAssets.empty"),
        noSettings: t("settings.assetManagement.cryptoAssets.noSettings"),
      },
      cryptoAssetConfirmations: {
        title: t("settings.assetManagement.cryptoAssetConfirmations.title"),
        description: t("settings.assetManagement.cryptoAssetConfirmations.description"),
        decrease: t("settings.assetManagement.cryptoAssetConfirmations.decrease"),
        increase: t("settings.assetManagement.cryptoAssetConfirmations.increase"),
      },
      cryptoAssetUnit: {
        title: t("settings.assetManagement.cryptoAssetUnit.title"),
        description: t("settings.assetManagement.cryptoAssetUnit.description"),
      },
    }),
    [t],
  );
}
