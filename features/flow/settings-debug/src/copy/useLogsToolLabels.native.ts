import { useTranslation } from "@shared/i18n";

export function useLogsToolLabels() {
  const { t } = useTranslation();
  return {
    filterPlaceholder: t("settings.debug.logs.filterPlaceholder"),
    empty: t("settings.debug.logs.empty"),
    exportLabel: t("settings.debug.logs.export"),
  };
}
