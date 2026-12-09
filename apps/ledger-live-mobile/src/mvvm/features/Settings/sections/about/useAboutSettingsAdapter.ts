import { useMemo } from "react";
import { Platform } from "react-native";
import { trackAboutRowSelect, type SettingsAboutPort } from "@features/flow-settings-about";
import { useFeature } from "@features/platform-feature-flags";
import { useLocalizedTermsUrl } from "~/logic/terms";
import useRatings from "~/logic/ratings";
import getFullAppVersion from "~/logic/version";
import { urls } from "~/utils/urls";

/** The store page the rate row opens, named after the store on each platform. */
const STORE_REVIEW =
  Platform.OS === "ios"
    ? { url: urls.applestoreRate, storeName: "App Store" }
    : { url: urls.playstore, storeName: "Play Store" };

/**
 * The About section's port on mobile: the app version, the localized terms page and, behind
 * `ratingsPrompt`, the feedback flow and the store review page. The social links come from the
 * package. The developer tools unlock from the Settings title instead of the version row.
 */
export function useAboutSettingsAdapter(): SettingsAboutPort {
  const termsUrl = useLocalizedTermsUrl();
  const ratingsPrompt = useFeature("ratingsPrompt");
  const { handleSettingsRateApp } = useRatings();
  const version = getFullAppVersion();
  const showFeedback = ratingsPrompt?.enabled ?? false;

  return useMemo(
    () => ({
      version,
      termsUrl,
      ...(showFeedback && { feedback: handleSettingsRateApp, storeReview: STORE_REVIEW }),
      onRowSelect: trackAboutRowSelect,
    }),
    [version, termsUrl, showFeedback, handleSettingsRateApp],
  );
}
