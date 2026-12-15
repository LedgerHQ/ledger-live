import { useTranslation } from "@shared/i18n";

export function useStartTourToolLabels() {
  const { t } = useTranslation();
  return {
    productTour: {
      title: t("settings.debug.startTour.productTour.title"),
      description: t("settings.debug.startTour.productTour.description"),
    },
    q2Tour: {
      title: t("settings.debug.startTour.q2Tour.title"),
      description: t("settings.debug.startTour.q2Tour.description"),
    },
    q3Tour: {
      title: t("settings.debug.startTour.q3Tour.title"),
      description: t("settings.debug.startTour.q3Tour.description"),
    },
  };
}
