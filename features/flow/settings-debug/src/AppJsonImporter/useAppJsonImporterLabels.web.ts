import { useMemo } from "react";
import { useTranslation } from "@shared/i18n";

export function useAppJsonImporterLabels() {
  const { t } = useTranslation();
  return useMemo(
    () => ({
      title: t("settings.debug.appJson.title"),
      description: t("settings.debug.appJson.description"),
      button: t("settings.debug.appJson.button"),
      importing: t("settings.debug.appJson.importing"),
      invalidFileType: t("settings.debug.appJson.invalidFileType"),
      importFailed: (message: string) => t("settings.debug.appJson.importFailed", { message }),
      success: (count: number) => t("settings.debug.appJson.success", { count }),
      failed: (count: number) => t("settings.debug.appJson.failed", { count }),
    }),
    [t],
  );
}
