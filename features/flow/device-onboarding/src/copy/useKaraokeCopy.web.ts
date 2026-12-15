import { useMemo } from "react";
import { useTranslation } from "@shared/i18n";

export function useUnseededIntroKaraokeCopy() {
  const { t } = useTranslation();

  return useMemo(
    () => ({
      phrases: [
        t("deviceOnboarding.karaoke.intro.takeControl"),
        t("deviceOnboarding.karaoke.intro.keysStayWithYou"),
        t("deviceOnboarding.karaoke.intro.nothingMoves"),
        t("deviceOnboarding.karaoke.intro.setUp"),
      ],
      tapLabel: t("deviceOnboarding.karaoke.clickToContinue"),
      actionLabel: t("deviceOnboarding.karaoke.intro.cta"),
      closeLabel: t("deviceOnboarding.checks.close"),
    }),
    [t],
  );
}

export function useSuccessKaraokeCopy() {
  const { t } = useTranslation();

  return useMemo(
    () => ({
      phrases: [
        t("deviceOnboarding.karaoke.success.ready"),
        t("deviceOnboarding.karaoke.success.walletReady"),
      ],
      tapLabel: t("deviceOnboarding.karaoke.clickToContinue"),
      actionLabel: t("deviceOnboarding.karaoke.success.cta"),
    }),
    [t],
  );
}

export function useUnseededSuccessKaraokeCopy() {
  const { t } = useTranslation();

  return useMemo(
    () => ({
      phrases: [
        t("deviceOnboarding.karaoke.success.allSet"),
        t("deviceOnboarding.karaoke.success.timeToExplore"),
      ],
      tapLabel: t("deviceOnboarding.karaoke.clickToContinue"),
      actionLabel: t("deviceOnboarding.karaoke.success.cta"),
    }),
    [t],
  );
}

export function useSuccessKaraokeCopy() {
  const { t } = useTranslation();

  return useMemo(
    () => ({
      phrases: [
        t("deviceOnboarding.karaoke.success.ready"),
        t("deviceOnboarding.karaoke.success.walletReady"),
      ],
      tapLabel: t("deviceOnboarding.karaoke.clickToContinue"),
      actionLabel: t("deviceOnboarding.karaoke.success.cta"),
    }),
    [t],
  );
}

export function useUnseededSuccessKaraokeCopy() {
  const { t } = useTranslation();

  return useMemo(
    () => ({
      phrases: [
        t("deviceOnboarding.karaoke.success.allSet"),
        t("deviceOnboarding.karaoke.success.timeToExplore"),
      ],
      tapLabel: t("deviceOnboarding.karaoke.clickToContinue"),
      actionLabel: t("deviceOnboarding.karaoke.success.cta"),
    }),
    [t],
  );
}
