import { useTranslation } from "@shared/i18n";

export function useCrashesToolLabels() {
  const { t } = useTranslation();
  return {
    jsCrash: t("settings.debug.crashes.jsCrash"),
    renderUnhandled: t("settings.debug.crashes.renderUnhandled"),
    renderHandled: t("settings.debug.crashes.renderHandled"),
  };
}
