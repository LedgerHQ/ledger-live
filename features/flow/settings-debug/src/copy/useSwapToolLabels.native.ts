import { useCallback } from "react";
import { useTranslation } from "@shared/i18n";

export function useSwapToolLabels() {
  const { t } = useTranslation();
  const disableProvider = useCallback(
    (provider: string) => t("settings.debug.swap.disableProvider", { provider }),
    [t],
  );
  return { disableProvider };
}
