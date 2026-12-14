import { useTranslation } from "@shared/i18n";
import { useRecoverPitchCopy } from "./useRecoverPitchCopy";

export function useRecoverNewSeedCopy() {
  const { t } = useTranslation();

  return {
    ...useRecoverPitchCopy(),
    tapLabel: t("deviceOnboarding.karaoke.clickToContinue"),
  };
}
