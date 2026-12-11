import { mockSettingsLanguage } from "./schema.mock";
import type { SettingsLanguageState } from "./types";

export function mockSettingsLanguageSliceState(overrides: Partial<SettingsLanguageState> = {}) {
  return { settingsLanguage: mockSettingsLanguage(overrides) };
}
