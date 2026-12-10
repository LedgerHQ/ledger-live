import { mockSettingsPrivacy } from "./schema.mock";
import type { SettingsPrivacyState } from "./types";

export function mockSettingsPrivacySliceState(overrides: Partial<SettingsPrivacyState> = {}) {
  return { settingsPrivacy: mockSettingsPrivacy(overrides) };
}
