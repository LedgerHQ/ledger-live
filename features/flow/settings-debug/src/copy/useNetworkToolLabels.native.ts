import { useTranslation } from "@shared/i18n";

export function useNetworkToolLabels() {
  const { t } = useTranslation();
  return { description: t("settings.debug.network.description") };
}
