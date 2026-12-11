import { settingsNotificationsSchema } from "./schema";
import type { SettingsNotificationsState } from "./types";

/** Key of the saved `settings` blob, unchanged from before the values moved here. */
export const SETTINGS_NOTIFICATIONS_SAVED_KEY = "notifications";

export function settingsNotificationsToSaved(
  state: SettingsNotificationsState,
): Record<string, unknown> {
  return { [SETTINGS_NOTIFICATIONS_SAVED_KEY]: state };
}

/** Reads the saved values it knows and ignores the others, so a partial saved object restores. */
export function settingsNotificationsFromSaved(
  saved: Record<string, unknown>,
): Partial<SettingsNotificationsState> {
  const value = saved[SETTINGS_NOTIFICATIONS_SAVED_KEY];
  if (typeof value !== "object" || value === null) return {};
  const restored: Partial<SettingsNotificationsState> = {};
  for (const field of Object.keys(settingsNotificationsSchema.shape) as Array<
    keyof SettingsNotificationsState
  >) {
    const fieldValue: unknown = Reflect.get(value, field);
    if (settingsNotificationsSchema.shape[field].safeParse(fieldValue).success) {
      Object.assign(restored, { [field]: fieldValue });
    }
  }
  return restored;
}
