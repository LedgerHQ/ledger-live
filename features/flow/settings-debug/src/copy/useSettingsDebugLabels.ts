import { useMemo } from "react";
import { useTranslation } from "@shared/i18n";

export type SettingsDebugLabels = Readonly<{
  userId: Readonly<{ title: string; copied: string }>;
  restoreSettings: string;
  forgetDevices: string;
  jsEngine: string;
  resetOnboardingState: Readonly<{ title: string; description: string; tag: string }>;
  skipOnboarding: Readonly<{ title: string; description: string }>;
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
      restoreSettings: t("settings.debug.restoreSettings"),
      forgetDevices: t("settings.debug.forgetDevices"),
      jsEngine: t("settings.debug.jsEngine.title"),
      resetOnboardingState: {
        title: t("settings.debug.resetOnboardingState.title"),
        description: t("settings.debug.resetOnboardingState.description"),
        tag: t("settings.debug.tags.destructive"),
      },
      skipOnboarding: {
        title: t("settings.debug.skipOnboarding.title"),
        description: t("settings.debug.skipOnboarding.description"),
      },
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
