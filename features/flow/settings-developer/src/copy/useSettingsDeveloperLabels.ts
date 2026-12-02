import { useMemo } from "react";
import { useTranslation } from "@shared/i18n";

type TitleAndDescription = Readonly<{ title: string; description: string }>;

export type SettingsDeveloperLabels = Readonly<{
  developerMode: TitleAndDescription;
  allowDebugApps: TitleAndDescription;
  allowExperimentalApps: TitleAndDescription;
  mockAppUpdate: TitleAndDescription;
  catalogProvider: TitleAndDescription;
  catalogProviderUrl: Readonly<{ title: string; placeholder: string; apply: string }>;
  enablePlatformDevTools: TitleAndDescription;
  exchangeDevMode: TitleAndDescription;
  exchangeProviderInfo: Readonly<{
    title: string;
    description: string;
    placeholder: string;
    apply: string;
  }>;
  exchangeTestPartnerMode: TitleAndDescription;
}>;

export function useSettingsDeveloperLabels(): SettingsDeveloperLabels {
  const { t } = useTranslation();
  return useMemo(
    () => ({
      developerMode: {
        title: t("settings.developerSection.developerMode.title"),
        description: t("settings.developerSection.developerMode.description"),
      },
      allowDebugApps: {
        title: t("settings.developerSection.allowDebugApps.title"),
        description: t("settings.developerSection.allowDebugApps.description"),
      },
      allowExperimentalApps: {
        title: t("settings.developerSection.allowExperimentalApps.title"),
        description: t("settings.developerSection.allowExperimentalApps.description"),
      },
      mockAppUpdate: {
        title: t("settings.developerSection.mockAppUpdate.title"),
        description: t("settings.developerSection.mockAppUpdate.description"),
      },
      catalogProvider: {
        title: t("settings.developerSection.catalogProvider.title"),
        description: t("settings.developerSection.catalogProvider.description"),
      },
      catalogProviderUrl: {
        title: t("settings.developerSection.catalogProviderUrl.title"),
        placeholder: t("settings.developerSection.catalogProviderUrl.placeholder"),
        apply: t("settings.developerSection.catalogProviderUrl.apply"),
      },
      enablePlatformDevTools: {
        title: t("settings.developerSection.enablePlatformDevTools.title"),
        description: t("settings.developerSection.enablePlatformDevTools.description"),
      },
      exchangeDevMode: {
        title: t("settings.developerSection.exchangeDevMode.title"),
        description: t("settings.developerSection.exchangeDevMode.description"),
      },
      exchangeProviderInfo: {
        title: t("settings.developerSection.exchangeProviderInfo.title"),
        description: t("settings.developerSection.exchangeProviderInfo.description"),
        placeholder: t("settings.developerSection.exchangeProviderInfo.placeholder"),
        apply: t("settings.developerSection.exchangeProviderInfo.apply"),
      },
      exchangeTestPartnerMode: {
        title: t("settings.developerSection.exchangeTestPartnerMode.title"),
        description: t("settings.developerSection.exchangeTestPartnerMode.description"),
      },
    }),
    [t],
  );
}
