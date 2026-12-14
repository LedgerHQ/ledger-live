import { useMemo } from "react";
import { useTranslation } from "@shared/i18n";

export function useRemoveAllAccountsRowLabels() {
  const { t } = useTranslation();
  return useMemo(
    () => ({
      title: t("settings.debug.removeAllAccounts.title"),
      description: t("settings.debug.removeAllAccounts.description"),
      button: t("settings.debug.removeAllAccounts.button"),
      destructive: t("settings.debug.tags.destructive"),
      confirm: {
        title: t("settings.debug.removeAllAccounts.confirm.title"),
        description: t("settings.debug.removeAllAccounts.confirm.description"),
        confirm: t("settings.debug.removeAllAccounts.confirm.confirm"),
        cancel: t("settings.debug.removeAllAccounts.confirm.cancel"),
      },
    }),
    [t],
  );
}
