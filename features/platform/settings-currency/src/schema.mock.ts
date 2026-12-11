import { settingsCurrencySchema } from "./schema";
import type { SettingsCurrencyState } from "./types";

export function mockSettingsCurrency(overrides: Partial<SettingsCurrencyState> = {}) {
  return settingsCurrencySchema.parse({ counterValue: "USD", ...overrides });
}
