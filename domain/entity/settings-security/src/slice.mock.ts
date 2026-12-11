import { mockSettingsSecurity } from "./schema.mock";
import type { SettingsSecurityState } from "./types";

export function mockSettingsSecuritySliceState(overrides: Partial<SettingsSecurityState> = {}) {
  return { settingsSecurity: mockSettingsSecurity(overrides) };
}
