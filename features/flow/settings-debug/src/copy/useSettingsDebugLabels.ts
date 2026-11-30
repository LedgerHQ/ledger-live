import { useMemo } from "react";
import { useTranslation } from "@shared/i18n";

export type SettingsDebugLabels = Readonly<{
  userId: Readonly<{ title: string; copied: string }>;
}>;

export function useSettingsDebugLabels(): SettingsDebugLabels {
  const { t } = useTranslation();
  return useMemo(
    () => ({
      userId: {
        title: t("settings.debug.userId.title"),
        copied: t("settings.debug.userId.copied"),
      },
    }),
    [t],
  );
}
