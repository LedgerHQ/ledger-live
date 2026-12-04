import { useMemo } from "react";
import { useTranslation } from "@shared/i18n";

export function useSetupCopy() {
  const { t } = useTranslation();

  return useMemo(
    () => ({
      title: t("deviceOnboarding.setup.title"),
      closeLabel: t("deviceOnboarding.checks.close"),
      startLabel: t("deviceOnboarding.checks.idle.cta"),
      supportLabel: t("earlySecurityCheck.genuineCheckNonGenuineDrawer.supportCta"),
    }),
    [t],
  );
}
