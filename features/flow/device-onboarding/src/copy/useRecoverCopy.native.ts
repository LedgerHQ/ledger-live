import { useTranslation } from "@shared/i18n";

export function useRecoverRestoreCopy() {
  const { t } = useTranslation();

  return {
    title: t("deviceOnboarding.recover.restore.title"),
    description: t("deviceOnboarding.recover.restore.description"),
    identity: t("deviceOnboarding.recover.restore.identity"),
    phrase: t("deviceOnboarding.recover.restore.phrase"),
    continueLabel: t("deviceOnboarding.recover.restore.cta"),
    closeLabel: t("deviceOnboarding.checks.close"),
  };
}

export function useRecoverNewSeedCopy() {
  const { t } = useTranslation();

  return {
    phrases: [
      t("deviceOnboarding.karaoke.recover.tooManyBackups"),
      t("deviceOnboarding.karaoke.recover.encryptedBackup"),
      t("deviceOnboarding.karaoke.recover.thereWhenYouNeedIt"),
    ],
    tapLabel: t("deviceOnboarding.karaoke.tapToContinue"),
    closeLabel: t("deviceOnboarding.checks.close"),
    title: t("deviceOnboarding.karaoke.recover.title"),
    description: t("deviceOnboarding.karaoke.recover.description"),
    price: t("deviceOnboarding.karaoke.recover.price"),
    protectLabel: t("deviceOnboarding.karaoke.recover.protect"),
    skipLabel: t("deviceOnboarding.karaoke.recover.skip"),
    sheet: {
      title: t("deviceOnboarding.karaoke.recover.sheet.title"),
      points: [
        {
          id: "identity",
          title: t("deviceOnboarding.karaoke.recover.sheet.identity.title"),
          description: t("deviceOnboarding.karaoke.recover.sheet.identity.description"),
        },
        {
          id: "security",
          title: t("deviceOnboarding.karaoke.recover.sheet.security.title"),
          description: t("deviceOnboarding.karaoke.recover.sheet.security.description"),
        },
        {
          id: "legacy",
          title: t("deviceOnboarding.karaoke.recover.sheet.legacy.title"),
          description: t("deviceOnboarding.karaoke.recover.sheet.legacy.description"),
        },
      ],
      startLabel: t("deviceOnboarding.karaoke.recover.sheet.start"),
      remindLabel: t("deviceOnboarding.karaoke.recover.sheet.remindLater"),
    },
  } as const;
}
