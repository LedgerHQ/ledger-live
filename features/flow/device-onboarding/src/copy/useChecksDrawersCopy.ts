import { useMemo } from "react";
import { useTranslation } from "@shared/i18n";
import type { ChecksDrawersCopy } from "../components/ChecksDrawers/types";

export function useChecksDrawersCopy(
  productName: string,
  isNewSettingsEnabled: boolean,
): ChecksDrawersCopy {
  const { t } = useTranslation();

  return useMemo(
    () => ({
      close: t("common.close"),
      retry: t("common.retry"),
      continueOnDeviceTitle: t("deviceOnboarding.continueOnDevice.title", { productName }),
      continueOnDeviceDescription: t("deviceOnboarding.continueOnDevice.description"),
      declinedTitle: t("deviceIntentExecutor.initialization.retryable.userRefused.title"),
      networkTitle: t("deviceOnboarding.checks.network.title"),
      networkDescription: t("deviceOnboarding.checks.network.description"),
      contactSupport: t("deviceIntentExecutor.initialization.cta.contactLedgerSupport"),
      unknownTitle: t("earlySecurityCheck.genuineCheckErrorDrawer.title"),
      unknownDescription: t("earlySecurityCheck.genuineCheckErrorDrawer.description", {
        productName,
      }),
      retryCta: t("earlySecurityCheck.genuineCheckErrorDrawer.retryCta"),
      skipUpdate: t("deviceOnboarding.checks.updating.skipCta"),
      cancelSetup: t("earlySecurityCheck.genuineCheckErrorDrawer.cancelCta"),
      providerTitle: t("earlySecurityCheck.genuineCheckErrorDrawer.notFoundEntity.title"),
      providerDescription: t(
        isNewSettingsEnabled
          ? "earlySecurityCheck.genuineCheckErrorDrawer.notFoundEntity.descriptionNewSettings"
          : "earlySecurityCheck.genuineCheckErrorDrawer.notFoundEntity.description",
        { productName },
      ),
      goToSettings: t("earlySecurityCheck.genuineCheckErrorDrawer.notFoundEntity.settingsCta"),
      notGenuineTitle: t("earlySecurityCheck.genuineCheckNonGenuineDrawer.title", { productName }),
      notGenuineDescription: t("earlySecurityCheck.genuineCheckNonGenuineDrawer.description", {
        productName,
      }),
      notGenuineSupport: t("earlySecurityCheck.genuineCheckNonGenuineDrawer.supportCta"),
    }),
    [t, productName, isNewSettingsEnabled],
  );
}
