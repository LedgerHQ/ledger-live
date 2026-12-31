import { useMemo } from "react";
import { useTranslation } from "@shared/i18n";
import type { UnseededIntroPhrases } from "./unseededIntroPhrases";

export function useSuccessKaraokeCopy() {
  const { t } = useTranslation();

  return useMemo(
    () => ({
      phrases: [
        t("deviceOnboarding.karaoke.success.ready"),
        t("deviceOnboarding.karaoke.success.walletReady"),
      ],
      tapLabel: t("deviceOnboarding.karaoke.tapToContinue"),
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
      tapLabel: t("deviceOnboarding.karaoke.tapToContinue"),
      actionLabel: t("deviceOnboarding.karaoke.success.cta"),
    }),
    [t],
  );
}

export function useUnseededIntroKaraokeCopy() {
  const { t } = useTranslation();

  return useMemo(
    () => ({
      phrases: [
        t("deviceOnboarding.karaoke.intro.takeControl"),
        t("deviceOnboarding.karaoke.intro.keysStayWithYou"),
        t("deviceOnboarding.karaoke.intro.nothingMoves"),
        t("deviceOnboarding.karaoke.intro.setUp"),
      ] satisfies UnseededIntroPhrases,
      tapLabel: t("deviceOnboarding.karaoke.tapToContinue"),
      actionLabel: t("deviceOnboarding.karaoke.intro.cta"),
      closeLabel: t("deviceOnboarding.checks.close"),
    }),
    [t],
  );
}
