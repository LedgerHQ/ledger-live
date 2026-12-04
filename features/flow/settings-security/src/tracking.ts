import { SETTINGS_TRACKING_PAGES, trackSettingsToggle } from "@features/flow-settings";

type SecurityToggle = "hideBalance" | "appLock" | "biometrics" | "mevProtection";

/** The `toggle` values of the tracking plan. */
const TOGGLES: Readonly<Record<SecurityToggle, string>> = {
  hideBalance: "hide balance",
  appLock: "app lock",
  biometrics: "face id",
  mevProtection: "mev protection",
};

/** MEV protection was mandatory in the legacy screens, so it still is. */
const MANDATORY_TOGGLES: ReadonlySet<SecurityToggle> = new Set(["mevProtection"]);

export function trackSecurityToggle(id: SecurityToggle, enabled: boolean) {
  trackSettingsToggle(
    { toggle: TOGGLES[id], enabled, page: SETTINGS_TRACKING_PAGES.security },
    { mandatory: MANDATORY_TOGGLES.has(id) },
  );
}
