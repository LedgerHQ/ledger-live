import { settingsLanguageSchema } from "./schema";
import type { SettingsLanguageState } from "./types";

export function mockSettingsLanguage(overrides: Partial<SettingsLanguageState> = {}) {
  return settingsLanguageSchema.parse({
    language: null,
    locale: null,
    region: null,
    languageIsSetByUser: false,
    ...overrides,
  });
}
