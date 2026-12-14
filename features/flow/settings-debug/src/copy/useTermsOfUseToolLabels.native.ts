import { useTranslation } from "@shared/i18n";

export function useTermsOfUseToolLabels() {
  const { t } = useTranslation();
  return {
    description: t("settings.debug.termsOfUse.description"),
    reset: t("settings.debug.termsOfUse.reset"),
  };
}
