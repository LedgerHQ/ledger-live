import { settingsNotificationsSchema } from "./schema";
import type { SettingsNotificationsState } from "./types";

export function mockSettingsNotifications(overrides: Partial<SettingsNotificationsState> = {}) {
  return settingsNotificationsSchema.parse({
    areNotificationsAllowed: true,
    announcementsCategory: true,
    largeMoverCategory: true,
    transactionsAlertsCategory: false,
    totalMarketCap: true,
    topGainersLosers: true,
    ...overrides,
  });
}
