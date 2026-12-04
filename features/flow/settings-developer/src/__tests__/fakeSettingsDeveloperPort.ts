import type { SettingsDeveloperPort, SettingsDeveloperValues } from "../ports";

const BASE_VALUES = {
  developerMode: false,
  developerModeReadOnly: false,
  allowDebugApps: false,
  allowExperimentalApps: false,
  mockAppUpdate: false,
  catalogProvider: "production",
  exchangeDevMode: false,
  exchangeTestPartnerMode: false,
} satisfies SettingsDeveloperValues;

export function createFakeSettingsDeveloperPort(overrides: Partial<SettingsDeveloperValues> = {}) {
  return {
    values: { ...BASE_VALUES, enablePlatformDevTools: false, localApps: [], ...overrides },
    setValue: jest.fn(),
    applyExchangeProviderInfo: jest.fn(),
    checkCatalogProvider: jest.fn().mockResolvedValue(true),
    importLocalApps: jest.fn(),
    createLocalApp: jest.fn(),
    openLocalApp: jest.fn(),
    exportLocalApp: jest.fn(),
    removeLocalApp: jest.fn(),
  } satisfies SettingsDeveloperPort;
}

/** A port like the mobile one: local apps and the CAL reference live in screens of the app. */
export function createFakeScreenSettingsDeveloperPort(
  overrides: Partial<SettingsDeveloperValues> = {},
) {
  return {
    values: { ...BASE_VALUES, ...overrides },
    setValue: jest.fn(),
    applyExchangeProviderInfo: jest.fn(),
    checkCatalogProvider: jest.fn().mockResolvedValue(true),
    openLocalApps: jest.fn(),
    openCalReference: jest.fn(),
  } satisfies SettingsDeveloperPort;
}
