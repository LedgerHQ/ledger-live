import {
  SETTINGS_TRACKING_PAGES,
  trackSettingsButton,
  trackSettingsToggle,
} from "@features/flow-settings";
import type { PrivacyToggleRowId } from "./logic/privacyRows";
import type { PrivacyStateEvent } from "./Privacy.types";
import type { PrivacySettingsValues } from "./types";

/** The `toggle` values of the tracking plan. The shared Analytics toggle has none. */
const TRACKED_TOGGLES: Readonly<Partial<Record<PrivacyToggleRowId, string>>> = {
  bugReports: "bug reports",
  appPerformance: "app performance",
  personalizedExperience: "personalised recommendations",
};

/** Mandatory, as it follows a consent change. */
export function trackPrivacyToggle(id: PrivacyToggleRowId, value: boolean): void {
  const toggle = TRACKED_TOGGLES[id];
  if (!toggle) return;
  trackSettingsToggle(
    { toggle, enabled: value, page: SETTINGS_TRACKING_PAGES.privacy },
    { mandatory: true },
  );
}

export function trackPrivacyPolicyOpen(): void {
  trackSettingsButton({ button: "privacy policy", page: SETTINGS_TRACKING_PAGES.privacy });
}

/** The shared Analytics toggle, which the tracking plan does not name, keeps its state event. */
export function getPrivacyStateEvents(values: PrivacySettingsValues): readonly PrivacyStateEvent[] {
  if (values.separateAnalyticsConsents) return [];

  const analyticsEnabled = values.analytics && values.personalizedRecommendations;
  return [
    {
      id: "analytics",
      event: analyticsEnabled ? "AnalyticsEnabled" : "AnalyticsDisabled",
      mandatory: true,
    },
  ];
}
