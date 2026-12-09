import { settingsSecuritySchema } from "./schema";
import type { SettingsSecurityState } from "./types";

export function mockSettingsSecurity(overrides: Partial<SettingsSecurityState> = {}) {
  return settingsSecuritySchema.parse({
    hideBalance: false,
    mevProtection: true,
    autoLockTimeout: 10,
    ...overrides,
  });
}
