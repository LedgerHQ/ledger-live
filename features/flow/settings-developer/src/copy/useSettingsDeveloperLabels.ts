import { useMemo } from "react";
import { useTranslation } from "@shared/i18n";

type TitleAndDescription = Readonly<{ title: string; description: string }>;

export type SettingsDeveloperLabels = Readonly<{
  developerMode: TitleAndDescription;
  allowDebugApps: TitleAndDescription;
  allowExperimentalApps: TitleAndDescription;
  mockAppUpdate: TitleAndDescription;
  catalogProvider: Readonly<{
    title: string;
    description: string;
    production: string;
    custom: string;
    placeholder: string;
    apply: string;
    checking: string;
    invalid: string;
    valid: string;
  }>;
  enablePlatformDevTools: TitleAndDescription;
  localApps: Readonly<{
    title: string;
    description: string;
    browse: string;
    create: string;
    open: string;
    more: string;
    export: string;
    delete: string;
  }>;
  exchangeDevMode: TitleAndDescription;
  exchangeProviderInfo: Readonly<{
    title: string;
    description: string;
    placeholder: string;
    apply: string;
  }>;
  exchangeTestPartnerMode: TitleAndDescription;
  calReference: TitleAndDescription;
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
        production: t("settings.developerSection.catalogProvider.production"),
        custom: t("settings.developerSection.catalogProvider.custom"),
        placeholder: t("settings.developerSection.catalogProvider.placeholder"),
        apply: t("settings.developerSection.catalogProvider.apply"),
        checking: t("settings.developerSection.catalogProvider.checking"),
        invalid: t("settings.developerSection.catalogProvider.invalid"),
        valid: t("settings.developerSection.catalogProvider.valid"),
      },
      enablePlatformDevTools: {
        title: t("settings.developerSection.enablePlatformDevTools.title"),
        description: t("settings.developerSection.enablePlatformDevTools.description"),
      },
      localApps: {
        title: t("settings.developerSection.localApps.title"),
        description: t("settings.developerSection.localApps.description"),
        browse: t("settings.developerSection.localApps.browse"),
        create: t("settings.developerSection.localApps.create"),
        open: t("settings.developerSection.localApps.open"),
        more: t("settings.developerSection.localApps.more"),
        export: t("settings.developerSection.localApps.export"),
        delete: t("settings.developerSection.localApps.delete"),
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
      calReference: {
        title: t("settings.developerSection.calReference.title"),
        description: t("settings.developerSection.calReference.description"),
      },
    }),
    [t],
  );
}
