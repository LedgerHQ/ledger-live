import { settingsThemeSchema } from "./schema";
import type { SettingsThemeState } from "./types";

export function mockSettingsTheme(overrides: Partial<SettingsThemeState> = {}) {
  return settingsThemeSchema.parse({ theme: "dark", osTheme: null, ...overrides });
}
