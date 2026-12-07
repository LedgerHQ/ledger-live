import { useTranslation } from "@shared/i18n";

export function useSyncOfferCopy() {
  const { t } = useTranslation();

  return {
    closeLabel: t("deviceOnboarding.checks.close"),
    synchronizingTitle: t("deviceOnboarding.checks.synchronizing.title"),
    success: {
      title: t("deviceOnboarding.syncOffer.success.title"),
      continueLabel: t("deviceOnboarding.syncOffer.success.cta"),
    },
    offer: {
      title: t("deviceOnboarding.syncOffer.title"),
      description: t("deviceOnboarding.syncOffer.description"),
      learnMoreLabel: t("deviceOnboarding.syncOffer.learnMore"),
      activateLabel: t("deviceOnboarding.syncOffer.activate"),
      skipLabel: t("deviceOnboarding.syncOffer.skip"),
    },
  };
}
