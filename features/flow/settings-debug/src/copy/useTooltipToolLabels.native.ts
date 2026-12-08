import { useTranslation } from "@shared/i18n";

export function useTooltipToolLabels() {
  const { t } = useTranslation();
  return {
    title: t("settings.debug.tooltip.title"),
    label: t("settings.debug.tooltip.label"),
    tooltip: t("settings.debug.tooltip.tooltip"),
  };
}
