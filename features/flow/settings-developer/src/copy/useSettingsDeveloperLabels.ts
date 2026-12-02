import { useMemo } from "react";
import { useTranslation } from "@shared/i18n";

type TitleAndDescription = Readonly<{ title: string; description: string }>;

export type SettingsDeveloperLabels = Readonly<{
  developerMode: TitleAndDescription;
  allowDebugApps: TitleAndDescription;
  allowExperimentalApps: TitleAndDescription;
  mockAppUpdate: TitleAndDescription;
  exchangeDevMode: TitleAndDescription;
  exchangeProviderInfo: Readonly<{
    title: string;
    description: string;
    placeholder: string;
    apply: string;
  }>;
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
    }),
    [t],
  );
}
