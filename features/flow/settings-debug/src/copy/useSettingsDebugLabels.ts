import { useMemo } from "react";
import { useTranslation } from "@shared/i18n";

export type SettingsDebugLabels = Readonly<{
  userId: Readonly<{ title: string; copied: string }>;
  jsEngine: string;
  analyticsConsole: Readonly<{ title: string; description: string }>;
  themeToggle: Readonly<{ title: string; description: string }>;
  recoverDeeplinks: Readonly<{
    title: string;
    description: (environment: string | undefined) => string;
  }>;
  mockServerTransport: Readonly<{ title: string; description: string }>;
  jsThreadMonitor: Readonly<{ title: string; description: string }>;
}>;

export function useSettingsDebugLabels(): SettingsDebugLabels {
  const { t } = useTranslation();
  return useMemo(
    () => ({
      userId: {
        title: t("settings.debug.userId.title"),
        copied: t("settings.debug.userId.copied"),
      },
      jsEngine: t("settings.debug.jsEngine.title"),
      analyticsConsole: {
        title: t("settings.debug.analyticsConsole.title"),
        description: t("settings.debug.analyticsConsole.description"),
      },
      themeToggle: {
        title: t("settings.debug.themeToggle.title"),
        description: t("settings.debug.themeToggle.description"),
      },
      recoverDeeplinks: {
        title: t("settings.debug.recoverDeeplinks.title"),
        description: environment =>
          t("settings.debug.recoverDeeplinks.description", {
            environment: environment ?? t("settings.debug.recoverDeeplinks.noEnvironment"),
          }),
      },
      mockServerTransport: {
        title: t("settings.debug.mockServerTransport.title"),
        description: t("settings.debug.mockServerTransport.description"),
      },
      jsThreadMonitor: {
        title: t("settings.debug.jsThreadMonitor.title"),
        description: t("settings.debug.jsThreadMonitor.description"),
      },
    }),
    [t],
  );
}
