import { track } from "@shared/analytics";
import { SETTINGS_TRACKING_PAGES, trackSettingsToggle } from "@features/flow-settings";
import type { SecurityPlatform } from "./logic/securityRows";
import type { SecuritySettingsValues } from "./types";
import type { SecurityStateEvent } from "./Security.types";

const toggleState = (value: boolean) => (value ? "ON" : "OFF");

type SecurityToggle = "hideBalance" | "appLock" | "biometrics" | "mevProtection";

/** The `toggle` values of the tracking plan, sent on mobile. */
const MOBILE_TOGGLES: Readonly<Record<SecurityToggle, string>> = {
  hideBalance: "hide balance",
  appLock: "app lock",
  biometrics: "face id",
  mevProtection: "mev protection",
};

/** MEV protection was mandatory in the legacy screens, so it still is. */
const MANDATORY_TOGGLES: ReadonlySet<SecurityToggle> = new Set(["mevProtection"]);

function trackMobileToggle(id: SecurityToggle, enabled: boolean) {
  trackSettingsToggle(
    { toggle: MOBILE_TOGGLES[id], enabled, page: SETTINGS_TRACKING_PAGES.security },
    { mandatory: MANDATORY_TOGGLES.has(id) },
  );
}

/** Mobile: the tracking plan event. Desktop: the event of the discreet mode button of the top bar. */
export function trackHideBalanceToggle(value: boolean, platform: SecurityPlatform) {
  if (platform === "mobile") {
    trackMobileToggle("hideBalance", value);
    return;
  }
  track("button_clicked", { button: "Discreet mode", toggle: toggleState(value) });
}

/** Mobile: the tracking plan event. Desktop: the event of the legacy MEV protection toggle. */
export function trackMevProtectionToggle(value: boolean, platform: SecurityPlatform) {
  if (platform === "mobile") {
    trackMobileToggle("mevProtection", value);
    return;
  }
  track(
    "toggle_clicked",
    { toggleAction: toggleState(value), toggle: "MEV", page: "Page Settings General" },
    { mandatory: true },
  );
}

/** The App lock and biometrics toggles send the tracking plan event on mobile only. */
export function trackAppLockToggle(
  id: Extract<SecurityToggle, "appLock" | "biometrics">,
  enabled: boolean,
  platform: SecurityPlatform,
) {
  if (platform === "mobile") trackMobileToggle(id, enabled);
}

/**
 * The events the legacy desktop General screen sends when the password or MEV protection state
 * changes. On mobile the tracking plan replaces them with the toggle events.
 */
export function getSecurityStateEvents(
  values: Pick<SecuritySettingsValues, "passwordSet" | "mevProtection">,
  platform: SecurityPlatform,
): readonly SecurityStateEvent[] {
  if (platform === "mobile") return [];

  return [
    { id: "appLock", event: values.passwordSet ? "PasswordEnabled" : "PasswordDisabled" },
    { id: "mevProtection", event: values.mevProtection ? "mev_activated" : "mev_disactivated" },
  ];
}
