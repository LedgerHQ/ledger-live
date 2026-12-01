import { useMemo } from "react";
import { useTranslation } from "@shared/i18n";

export type SettingsDebugLabels = Readonly<{
  userId: Readonly<{ title: string; copied: string }>;
  analyticsConsole: Readonly<{ title: string; description: string }>;
  themeToggle: Readonly<{ title: string; description: string }>;
}>;

export function useSettingsDebugLabels(): SettingsDebugLabels {
  const { t } = useTranslation();
  return useMemo(
    () => ({
      userId: {
        title: t("settings.debug.userId.title"),
        copied: t("settings.debug.userId.copied"),
      },
      analyticsConsole: {
        title: t("settings.debug.analyticsConsole.title"),
        description: t("settings.debug.analyticsConsole.description"),
      },
      themeToggle: {
        title: t("settings.debug.themeToggle.title"),
        description: t("settings.debug.themeToggle.description"),
      },
    }),
    [t],
  );
}
