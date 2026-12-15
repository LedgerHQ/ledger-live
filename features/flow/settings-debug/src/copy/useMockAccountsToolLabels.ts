import { useMemo } from "react";
import { useTranslation } from "@shared/i18n";
import { RANDOM_MOCK_ACCOUNTS_COUNT } from "../model/mockAccountsToolVocabulary";

const MAX_NAMED_CURRENCIES = 3;

export function useMockAccountsToolLabels() {
  const { t } = useTranslation();
  return useMemo(
    () => ({
      title: t("settings.debug.entries.mockAccounts"),
      back: t("settings.debug.back"),
      description: t("settings.debug.mockAccounts.description"),
      groups: {
        custom: t("settings.debug.mockAccounts.groups.custom"),
        presets: t("settings.debug.mockAccounts.groups.presets"),
      },
      currencies: {
        title: t("settings.debug.mockAccounts.currencies.title"),
        description: t("settings.debug.mockAccounts.currencies.description"),
        summary: (names: readonly string[]) => {
          if (names.length === 0) return t("settings.debug.mockAccounts.currencies.placeholder");
          if (names.length > MAX_NAMED_CURRENCIES) {
            return t("settings.debug.mockAccounts.currencies.selectedCount", {
              count: names.length,
            });
          }
          return names.join(", ");
        },
      },
      tokenIds: {
        title: t("settings.debug.mockAccounts.tokenIds.title"),
        description: t("settings.debug.mockAccounts.tokenIds.description"),
        placeholder: t("settings.debug.mockAccounts.tokenIds.placeholder"),
        generate: (count: number) => t("settings.debug.mockAccounts.tokenIds.generate", { count }),
      },
      presets: {
        random: {
          title: t("settings.debug.mockAccounts.presets.random.title"),
          description: t("settings.debug.mockAccounts.presets.random.description", {
            accounts: RANDOM_MOCK_ACCOUNTS_COUNT,
          }),
          button: t("settings.debug.mockAccounts.presets.random.button", {
            count: RANDOM_MOCK_ACCOUNTS_COUNT,
          }),
        },
        empty: {
          title: t("settings.debug.mockAccounts.presets.empty.title"),
          description: t("settings.debug.mockAccounts.presets.empty.description"),
          button: t("settings.debug.mockAccounts.presets.empty.button"),
        },
        stablecoins: {
          title: t("settings.debug.mockAccounts.presets.stablecoins.title"),
          description: t("settings.debug.mockAccounts.presets.stablecoins.description"),
          button: (count: number) =>
            t("settings.debug.mockAccounts.presets.stablecoins.button", { count }),
        },
        stocks: {
          title: t("settings.debug.mockAccounts.presets.stocks.title"),
          description: t("settings.debug.mockAccounts.presets.stocks.description"),
          button: (count: number) =>
            t("settings.debug.mockAccounts.presets.stocks.button", { count }),
          loading: t("settings.debug.mockAccounts.presets.stocks.loading"),
        },
      },
      picker: {
        title: t("settings.debug.mockAccounts.picker.title"),
        searchPlaceholder: t("settings.debug.mockAccounts.picker.searchPlaceholder"),
        empty: t("settings.debug.mockAccounts.picker.empty"),
        done: t("settings.debug.mockAccounts.picker.done"),
      },
      confirm: {
        title: t("settings.debug.mockAccounts.confirm.title"),
        description: t("settings.debug.mockAccounts.confirm.description"),
        confirm: t("settings.debug.mockAccounts.confirm.confirm"),
        cancel: t("settings.debug.mockAccounts.confirm.cancel"),
      },
      result: {
        success: (count: number) => t("settings.debug.mockAccounts.result.success", { count }),
        error: t("settings.debug.mockAccounts.result.error"),
        close: t("settings.debug.mockAccounts.result.close"),
      },
    }),
    [t],
  );
}
