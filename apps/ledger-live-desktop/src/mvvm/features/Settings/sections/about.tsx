import React, { useCallback, useMemo } from "react";
import { useTranslation } from "react-i18next";
import {
  buildFeedbackFormUrl,
  SettingsAbout,
  trackAboutRowSelect,
  type SettingsAboutPort,
} from "@features/flow-settings-about";
import { toast } from "@ledgerhq/lumen-ui-react";
import { userIdSelector } from "@domain/entity-client-identity";
import { useFeature } from "@features/platform-feature-flags";
import { TrackScreen } from "@shared/analytics-react";
import { getEnv } from "@shared/env";
import { useOpenLink } from "@shared/linking";
import { useDispatch, useSelector } from "LLD/hooks/redux";
import { urls } from "~/config/urls";
import { setDeveloperMode } from "~/renderer/actions/settings";
import { useLocalizedUrl } from "~/renderer/hooks/useLocalizedUrls";
import {
  developerModeSelector,
  languageSelector,
  lastSeenDeviceSelector,
  trackingEnabledSelector,
} from "~/renderer/reducers/settings";
import { osPlatform, osRelease } from "~/system";

const getAppVersion = () => (getEnv("PLAYWRIGHT_RUN") ? "0.0.0" : __APP_VERSION__);

function useFeedbackUrl(): string | null {
  const ratingsPrompt = useFeature("ratingsPrompt");
  const language = useSelector(languageSelector);
  const lastSeenDevice = useSelector(lastSeenDeviceSelector);
  const trackingEnabled = useSelector(trackingEnabledSelector);
  const userId = useSelector(userIdSelector);
  const equipmentId = trackingEnabled ? userId.exportUserIdForUserLogs() : null;
  const typeformUrl = ratingsPrompt?.enabled ? ratingsPrompt.params?.typeform_url : undefined;
  const modelId = lastSeenDevice?.modelId;
  const firmwareVersion = lastSeenDevice?.deviceInfo?.version;

  return useMemo(
    () =>
      buildFeedbackFormUrl(typeformUrl, {
        appVersion: getAppVersion(),
        language,
        platformOs: osPlatform(),
        platformVersion: osRelease(),
        modelId,
        firmwareVersion,
        equipmentId,
      }),
    [typeformUrl, language, modelId, firmwareVersion, equipmentId],
  );
}

function useDesktopAboutPort(): SettingsAboutPort {
  const dispatch = useDispatch();
  const { t } = useTranslation();
  const developerMode = useSelector(developerModeSelector);
  const termsUrl = useLocalizedUrl(urls.terms);
  const openLink = useOpenLink();
  const feedbackUrl = useFeedbackUrl();

  const feedback = useMemo(
    () => (feedbackUrl ? () => openLink(feedbackUrl, { sensitive: true }) : undefined),
    [feedbackUrl, openLink],
  );

  const unlockDeveloperTools = useCallback(() => {
    if (developerMode) return;
    dispatch(setDeveloperMode(true));
    toast.success({ title: t("settings.developer.toast.title") });
  }, [developerMode, dispatch, t]);

  return useMemo(
    () => ({
      version: getAppVersion(),
      termsUrl,
      unlockDeveloperTools,
      ...(feedback && { feedback }),
      onRowSelect: trackAboutRowSelect,
    }),
    [termsUrl, unlockDeveloperTools, feedback],
  );
}

/** The About section of the new Settings on desktop, shown behind the newSettings flag. */
export function DesktopAboutSection() {
  const port = useDesktopAboutPort();
  return (
    <>
      <TrackScreen category="Settings" name="About" />
      <SettingsAbout port={port} testID="settings-about" />
    </>
  );
}
