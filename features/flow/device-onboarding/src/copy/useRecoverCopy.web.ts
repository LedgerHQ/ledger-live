import { useTranslation } from "@shared/i18n";
import { useRecoverPitchCopy } from "./useRecoverPitchCopy";

export function useRecoverNewSeedCopy() {
  const { t } = useTranslation();

  return {
    ...useRecoverPitchCopy(),
    tapLabel: t("deviceOnboarding.karaoke.clickToContinue"),
  };
}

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
