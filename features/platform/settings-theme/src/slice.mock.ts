import { mockSettingsTheme } from "./schema.mock";
import type { SettingsThemeState } from "./types";

export function mockSettingsThemeSliceState(overrides: Partial<SettingsThemeState> = {}) {
  return { settingsTheme: mockSettingsTheme(overrides) };
}
