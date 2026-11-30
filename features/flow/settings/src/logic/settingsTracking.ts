import { track } from "@shared/analytics";

/** The `page` values of the Settings tracking plan. */
export const SETTINGS_TRACKING_PAGES = {
  home: "Page Settings",
  general: "Page Settings General",
  assetManagement: "Page Settings Asset Management",
  security: "Page Settings Security",
  notifications: "Page Settings Notifications",
  privacy: "Page Settings Privacy",
  about: "Page Settings About",
  help: "Page Settings Help",
  clearCacheModal: "Modal Clear Cache",
  resetModal: "Modal Reset Ledger Wallet",
} as const;

export type SettingsTrackingPage =
  (typeof SETTINGS_TRACKING_PAGES)[keyof typeof SETTINGS_TRACKING_PAGES];

export type SettingChangedEvent = Readonly<{
  setting: string;
  value: string;
  previousValue: string;
  page: SettingsTrackingPage;
}>;

export type SettingsToggleEvent = Readonly<{
  toggle: string;
  enabled: boolean;
  page: SettingsTrackingPage;
}>;

export type SettingsButtonEvent = Readonly<{ button: string; page: SettingsTrackingPage }>;

type SettingsTrackOptions = Readonly<{ mandatory?: boolean }>;

/** Sends `setting_changed`, unless the user picked the current value again. */
export function trackSettingChanged(event: SettingChangedEvent): void {
  if (event.value === event.previousValue) return;
  track("setting_changed", { ...event });
}

/** Sends `toggle_clicked`, `enabled` being the new state. */
export function trackSettingsToggle(
  event: SettingsToggleEvent,
  { mandatory = false }: SettingsTrackOptions = {},
): Promise<void> {
  return track("toggle_clicked", { ...event }, { mandatory });
}

export function trackSettingsButton(event: SettingsButtonEvent): Promise<void> {
  return track("button_clicked", { ...event });
}
