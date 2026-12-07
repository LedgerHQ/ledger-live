import { useTranslation } from "@shared/i18n";

export function useSnackbarsToolLabels() {
  const { t } = useTranslation();
  return {
    defaultText: t("settings.debug.snackbars.defaultText"),
    inputLabel: t("settings.debug.snackbars.inputLabel"),
    pushIncrementedId: t("settings.debug.snackbars.pushIncrementedId"),
    pushSameId: t("settings.debug.snackbars.pushSameId"),
  };
}
