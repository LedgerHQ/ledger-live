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
      catalogProvider: "production",
      enablePlatformDevTools: false,
      localApps: [],
      exchangeDevMode: false,
      exchangeTestPartnerMode: false,
      ...overrides,
    },
    setValue: jest.fn(),
    applyExchangeProviderInfo: jest.fn(),
    checkCatalogProvider: jest.fn().mockResolvedValue(true),
    importLocalApps: jest.fn(),
    createLocalApp: jest.fn(),
    openLocalApp: jest.fn(),
    exportLocalApp: jest.fn(),
    removeLocalApp: jest.fn(),
  };
}
