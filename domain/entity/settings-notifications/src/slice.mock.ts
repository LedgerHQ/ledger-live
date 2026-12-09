import { mockSettingsNotifications } from "./schema.mock";
import type { SettingsNotificationsState } from "./types";

export function mockSettingsNotificationsSliceState(
  overrides: Partial<SettingsNotificationsState> = {},
) {
  return { settingsNotifications: mockSettingsNotifications(overrides) };
}
