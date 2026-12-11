import { useTranslation } from "@shared/i18n";

export function useStorageMigrationToolLabels() {
  const { t } = useTranslation();
  return {
    summary: (storageType: string, count: number) =>
      t("settings.debug.storageMigration.summary", { storageType, count }),
    migration: t("settings.debug.storageMigration.migration"),
    migrate: {
      helper: t("settings.debug.storageMigration.migrate.helper"),
      button: t("settings.debug.storageMigration.migrate.button"),
    },
    reset: {
      helper: t("settings.debug.storageMigration.reset.helper"),
      button: t("settings.debug.storageMigration.reset.button"),
    },
    copy: {
      helper: t("settings.debug.storageMigration.copy.helper"),
      button: t("settings.debug.storageMigration.copy.button"),
    },
    triggerError: {
      helper: t("settings.debug.storageMigration.triggerError.helper"),
      button: t("settings.debug.storageMigration.triggerError.button"),
    },
  };
}
