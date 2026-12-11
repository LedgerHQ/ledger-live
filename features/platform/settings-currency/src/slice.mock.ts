import { mockSettingsCurrency } from "./schema.mock";
import type { SettingsCurrencyState } from "./types";

export function mockSettingsCurrencySliceState(overrides: Partial<SettingsCurrencyState> = {}) {
  return { settingsCurrency: mockSettingsCurrency(overrides) };
}
