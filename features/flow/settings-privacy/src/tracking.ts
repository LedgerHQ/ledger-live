import { track } from "@shared/analytics";
import {
  SETTINGS_TRACKING_PAGES,
  trackSettingsButton,
  trackSettingsToggle,
} from "@features/flow-settings";
import type { PrivacyToggleRowId } from "./logic/privacyRows";
import type { PrivacyStateEvent } from "./Privacy.types";
import type { PrivacyPlatform, PrivacySettingsValues } from "./types";

type ToggleEvent = Readonly<{ toggle: string; page: string }>;

const DESKTOP_TOGGLE_EVENTS: Readonly<Partial<Record<PrivacyToggleRowId, ToggleEvent>>> = {
  appPerformance: { toggle: "Analytics", page: "settings general" },
  personalizedExperience: { toggle: "personalised recommendations", page: "settings general" },
};

/** The `toggle` values of the tracking plan. Mobile always has separate consents. */
const MOBILE_TOGGLES: Readonly<Partial<Record<PrivacyToggleRowId, string>>> = {
  bugReports: "bug reports",
  appPerformance: "app performance",
  personalizedExperience: "personalised recommendations",
};

/**
 * Mobile: the tracking plan toggles. Desktop: the events of the legacy analytics toggles, and
 * none for the others. Both are mandatory, as they follow a consent change.
 */
export function trackPrivacyToggle(
  id: PrivacyToggleRowId,
  value: boolean,
  platform: PrivacyPlatform,
): void {
  if (platform === "mobile") {
    const toggle = MOBILE_TOGGLES[id];
    if (toggle) {
      trackSettingsToggle(
        { toggle, enabled: value, page: SETTINGS_TRACKING_PAGES.privacy },
        { mandatory: true },
      );
    }
    return;
  }

  const toggleEvent = DESKTOP_TOGGLE_EVENTS[id];
  if (!toggleEvent) return;
  track(
    "toggle_clicked",
    { toggle: toggleEvent.toggle, enabled: value, page: toggleEvent.page },
    { mandatory: true },
  );
}

/** Mobile: the tracking plan event. Desktop sends `OpenURL` through its linking. */
export function trackPrivacyPolicyOpen(platform: PrivacyPlatform): void {
  if (platform === "mobile") {
    trackSettingsButton({ button: "privacy policy", page: SETTINGS_TRACKING_PAGES.privacy });
  }
}

/**
 * The events the legacy desktop General screen sends each time a Privacy state changes. On mobile
 * the tracking plan toggles replace them.
 */
export function getPrivacyStateEvents(
  values: PrivacySettingsValues,
  platform: PrivacyPlatform,
): readonly PrivacyStateEvent[] {
  if (platform === "mobile") return [];

  const bugReportsEvent: PrivacyStateEvent = {
    id: "bugReports",
    event: values.bugReports ? "ReportBugsEnabled" : "ReportBugsDisabled",
  };
  if (values.separateAnalyticsConsents) return [bugReportsEvent];

  const analyticsEnabled = values.analytics && values.personalizedRecommendations;
  return [
    bugReportsEvent,
    {
      id: "analytics",
      event: analyticsEnabled ? "AnalyticsEnabled" : "AnalyticsDisabled",
      mandatory: true,
    },
  ];
}
