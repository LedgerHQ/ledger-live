import { useMemo } from "react";
import { useTranslation } from "@shared/i18n";

export function useChecksCopy() {
  const { t } = useTranslation();

  return useMemo(
    () => ({
      closeLabel: t("deviceOnboarding.checks.close"),
      synchronizing: { title: t("deviceOnboarding.checks.synchronizing.title") },
      idle: {
        title: t("deviceOnboarding.checks.idle.title"),
        description: t("deviceOnboarding.checks.idle.description"),
        primaryLabel: t("deviceOnboarding.checks.idle.cta"),
      },
      checking: {
        title: t("deviceOnboarding.checks.checking.title"),
        description: t("deviceOnboarding.checks.checking.description"),
        primaryLabel: t("deviceOnboarding.checks.checking.cta"),
      },
      updating: {
        title: t("deviceOnboarding.checks.updating.title"),
        description: t("deviceOnboarding.checks.updating.description"),
        primaryLabel: t("deviceOnboarding.checks.updating.installCta"),
        skipLabel: t("deviceOnboarding.checks.updating.skipCta"),
      },
      succeeded: {
        upToDateTitle: t("deviceOnboarding.checks.succeeded.title"),
        genuineTitle: t("deviceOnboarding.checks.succeeded.genuineTitle"),
        primaryLabel: t("deviceOnboarding.checks.succeeded.cta"),
      },
    }),
    [t],
  );
}
