import { useMemo } from "react";
import { useTranslation } from "@shared/i18n";

export type SettingsDebugLabels = Readonly<{
  userId: Readonly<{ title: string; copied: string }>;
  destructiveTag: string;
  restoreSettings: string;
  forgetDevices: string;
  jsEngine: string;
  resetOnboardingState: Readonly<{ title: string; description: string }>;
  skipOnboarding: Readonly<{ title: string; description: string }>;
  analyticsConsole: Readonly<{ title: string; description: string }>;
  themeToggle: Readonly<{ title: string; description: string }>;
  recoverDeeplinks: Readonly<{
    title: string;
    description: (environment: string | undefined) => string;
  }>;
  mockServerTransport: Readonly<{ title: string; description: string }>;
  jsThreadMonitor: Readonly<{ title: string; description: string }>;
  hideExperimentalHeader: Readonly<{ title: string; description: string }>;
  extendedAccountSearch: Readonly<{ title: string; description: string }>;
  forceProvider: Readonly<{ title: string; description: string }>;
  eip1559MinimumFeesGate: Readonly<{ title: string; description: string }>;
  eip1559PriorityFeeLowerGate: Readonly<{ title: string; description: string }>;
  eip1559BaseFeeMultiplier: Readonly<{ title: string; description: string }>;
  networkLogs: Readonly<{ title: string; description: string }>;
  stepper: Readonly<{ decrease: string; increase: string }>;
}>;

export function useSettingsDebugLabels(): SettingsDebugLabels {
  const { t } = useTranslation();
  return useMemo(
    () => ({
      userId: {
        title: t("settings.debug.userId.title"),
        copied: t("settings.debug.userId.copied"),
      },
      destructiveTag: t("settings.debug.tags.destructive"),
      restoreSettings: t("settings.debug.restoreSettings"),
      forgetDevices: t("settings.debug.forgetDevices"),
      jsEngine: t("settings.debug.jsEngine.title"),
      resetOnboardingState: {
        title: t("settings.debug.resetOnboardingState.title"),
        description: t("settings.debug.resetOnboardingState.description"),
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
      hideExperimentalHeader: {
        title: t("settings.debug.hideExperimentalHeader.title"),
        description: t("settings.debug.hideExperimentalHeader.description"),
      },
      extendedAccountSearch: {
        title: t("settings.debug.extendedAccountSearch.title"),
        description: t("settings.debug.extendedAccountSearch.description"),
      },
      forceProvider: {
        title: t("settings.debug.forceProvider.title"),
        description: t("settings.debug.forceProvider.description"),
      },
      eip1559MinimumFeesGate: {
        title: t("settings.debug.eip1559MinimumFeesGate.title"),
        description: t("settings.debug.eip1559MinimumFeesGate.description"),
      },
      eip1559PriorityFeeLowerGate: {
        title: t("settings.debug.eip1559PriorityFeeLowerGate.title"),
        description: t("settings.debug.eip1559PriorityFeeLowerGate.description"),
      },
      eip1559BaseFeeMultiplier: {
        title: t("settings.debug.eip1559BaseFeeMultiplier.title"),
        description: t("settings.debug.eip1559BaseFeeMultiplier.description"),
      },
      networkLogs: {
        title: t("settings.debug.networkLogs.title"),
        description: t("settings.debug.networkLogs.description"),
      },
      stepper: {
        decrease: t("settings.debug.stepper.decrease"),
        increase: t("settings.debug.stepper.increase"),
      },
    }),
    [t],
  );
}
