import { useTranslation } from "@shared/i18n";

export function useApplicationStateToolLabels() {
  const { t } = useTranslation();
  return {
    readInfo: t("settings.debug.applicationState.readInfo"),
    unsavedInfo: t("settings.debug.applicationState.unsavedInfo"),
    confirm: t("settings.debug.applicationState.confirm"),
    restore: t("settings.debug.applicationState.restore"),
    exportLabel: t("settings.debug.applicationState.export"),
    debugLabel: t("settings.debug.applicationState.debug"),
    invalidValueWarning: t("settings.debug.applicationState.invalidValueWarning"),
  };
}
