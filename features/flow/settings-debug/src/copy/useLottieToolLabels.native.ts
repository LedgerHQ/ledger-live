import { useCallback } from "react";
import { useTranslation } from "@shared/i18n";

export function useLottieToolLabels() {
  const { t } = useTranslation();
  const showing = useCallback(
    (animationKey: string) => t("settings.debug.lottie.showing", { animationKey }),
    [t],
  );
  return {
    showing,
    deviceModel: t("settings.debug.lottie.deviceModel"),
    animationKey: t("settings.debug.lottie.animationKey"),
    light: t("settings.debug.lottie.light"),
    dark: t("settings.debug.lottie.dark"),
    previous: t("settings.debug.lottie.previous"),
    next: t("settings.debug.lottie.next"),
  };
}
