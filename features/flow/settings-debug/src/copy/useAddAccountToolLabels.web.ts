import { useMemo } from "react";
import { useTranslation } from "@shared/i18n";

export function useAddAccountToolLabels() {
  const { t } = useTranslation();
  return useMemo(
    () => ({
      currency: t("settings.debug.addAccount.currency"),
      leave: t("settings.debug.addAccount.leave"),
      added: (count: number) => t("settings.debug.addAccount.added", { count }),
    }),
    [t],
  );
}
