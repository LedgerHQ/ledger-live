import { useCallback } from "react";
import { useTranslation } from "@shared/i18n";

export function useVideosToolLabels() {
  const { t } = useTranslation();
  const showing = useCallback(
    (videoKey: string) => t("settings.debug.videos.showing", { videoKey }),
    [t],
  );
  return {
    showing,
    fullScreenHint: t("settings.debug.videos.fullScreenHint"),
    videoKey: t("settings.debug.videos.videoKey"),
    resizeMode: t("settings.debug.videos.resizeMode"),
    previous: t("settings.debug.videos.previous"),
    next: t("settings.debug.videos.next"),
  };
}
