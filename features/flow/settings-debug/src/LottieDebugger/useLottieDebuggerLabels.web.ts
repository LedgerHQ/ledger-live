import { useMemo } from "react";
import { useTranslation } from "@shared/i18n";
import type { LottieTheme } from "./LottieDebugger.types";

export function useLottieDebuggerLabels() {
  const { t } = useTranslation();
  return useMemo(
    () => ({
      warning: t("settings.debug.lottie.warning"),
      deviceModel: t("settings.debug.lottie.deviceModel"),
      animation: t("settings.debug.lottie.animation"),
      theme: (theme: LottieTheme) => t(`settings.debug.lottie.${theme}`),
      summary: (animationKey: string, deviceModel: string) =>
        t("settings.debug.lottie.summary", { animationKey, deviceModel }),
      sameAnimationAs: (animationKey: string) =>
        t("settings.debug.lottie.sameAnimationAs", { animationKey }),
    }),
    [t],
  );
}
