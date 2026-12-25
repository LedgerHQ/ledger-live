import { useMemo } from "react";
import { useTranslation } from "@shared/i18n";
import type { SettingsConfirmSheetLabels } from "../components/SettingsConfirmSheet/SettingsConfirmSheet.types";

/** Wording of the confirmation that erases the app, shared by the Help page and the lock screen. */
export function useHardResetConfirmLabels(): SettingsConfirmSheetLabels {
  const { t } = useTranslation();
  return useMemo(
    () => ({
      title: t("settings.hardResetModal.title"),
      description: `${t("settings.hardResetModal.desc")} ${t("settings.hardResetModal.warning")}`,
      confirm: t("common.reset"),
      cancel: t("common.cancel"),
    }),
    [t],
  );
}
