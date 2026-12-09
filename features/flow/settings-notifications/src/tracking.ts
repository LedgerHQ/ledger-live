import {
  SETTINGS_TRACKING_PAGES,
  trackSettingsButton,
  trackSettingsToggle,
} from "@features/flow-settings";
import type { NotificationKey } from "./types";

/** The `toggle` values of the tracking plan. */
export const NOTIFICATION_TOGGLE_NAMES = {
  areNotificationsAllowed: "allow notifications",
  announcementsCategory: "announcements",
  largeMoverCategory: "price alerts",
  transactionsAlertsCategory: "transaction alerts",
  totalMarketCap: "total market cap",
  topGainersLosers: "top gainers losers",
} as const satisfies Record<NotificationKey, string>;

export function trackNotificationToggle(key: NotificationKey, enabled: boolean) {
  trackSettingsToggle({
    toggle: NOTIFICATION_TOGGLE_NAMES[key],
    enabled,
    page: SETTINGS_TRACKING_PAGES.notifications,
  });
}

/** The banner opens the phone settings to allow notifications. */
export function trackOsPermissionBannerPress() {
  trackSettingsButton({
    button: "enable notifications",
    page: SETTINGS_TRACKING_PAGES.notifications,
  });
}
