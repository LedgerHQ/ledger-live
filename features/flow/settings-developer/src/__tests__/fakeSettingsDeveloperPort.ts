import type { SettingsDeveloperPort, SettingsDeveloperValues } from "../ports";

export function createFakeSettingsDeveloperPort(
  overrides: Partial<SettingsDeveloperValues> = {},
): SettingsDeveloperPort {
  return {
    values: {
      developerMode: false,
      developerModeReadOnly: false,
      allowDebugApps: false,
      allowExperimentalApps: false,
      mockAppUpdate: false,
      enablePlatformDevTools: false,
      exchangeDevMode: false,
      exchangeTestPartnerMode: false,
      ...overrides,
    },
    setValue: jest.fn(),
    applyExchangeProviderInfo: jest.fn(),
  };
}
