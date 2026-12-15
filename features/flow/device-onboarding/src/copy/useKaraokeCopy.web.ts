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
