/**
 * @jest-environment jsdom
 */

import { settingsLanguageInitialState } from "@features/platform-settings-language";
import {
  settingsPrivacyInitialState,
  type SettingsPrivacyState,
} from "@features/platform-settings-privacy";
import { getBrazeCampaignCutoff } from "@ledgerhq/live-common/braze/anonymousUsers";
import { aDeviceInfoBuilder } from "@ledgerhq/live-common/mock/fixtures/aDeviceInfo";
import { DeviceModelId } from "@ledgerhq/types-devices";
import { FEATURE_FLAGS_INITIAL_STATE, type Features } from "@shared/feature-flags";
import { State } from ".";

jest.mock("~/helpers/systemLocale", () => ({
  ...jest.requireActual("~/helpers/systemLocale"),
  getAppLocale: () => "en-US",
}));
import {
  clearDismissedContentCards,
  purgeExpiredAnonymousUserNotifications,
  removeDismissedContentCards,
  setDismissedContentCards,
} from "../actions/settings";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { getFiatCurrencyByTicker, FiatCurrencySchema } from "@domain/entity-currency-fiat";
import reducer, {
  lastSeenDeviceSelector,
  languageSelector,
  localeSelector,
  INITIAL_STATE as SETTINGS_INITIAL_STATE,
  SettingsState,
  filterValidSettings,
  trackingEnabledSelector,
  canPushDeviceIdsSelector,
  counterValueCurrencySelector,
  counterValueIdOf,
  migrateLegacyCryptoCounterValue,
  getsupportedCountervalues,
  supportedCounterValuesSelector,
  possibleIntermediaries,
} from "./settings";
import type { FiatCurrency } from "@domain/entity-currency-fiat";
const invalidDeviceModelIds = ["nanoFTS", undefined, "whatever"];
const validDeviceModelIds: DeviceModelId[] = Object.values(DeviceModelId);

type PrivacyOverrides = Partial<Omit<SettingsPrivacyState, "consent">> & {
  consent?: Partial<SettingsPrivacyState["consent"]>;
};

const mockStateWithSettings = (
  privacy: PrivacyOverrides,
  analyticsOptInPatch: Partial<Features["analyticsOptIn"]> = {},
): State => ({
  ...({} as State),
  featureFlags: {
    ...FEATURE_FLAGS_INITIAL_STATE,
    resolved: {
      ...FEATURE_FLAGS_INITIAL_STATE.resolved,
      analyticsOptIn: {
        ...FEATURE_FLAGS_INITIAL_STATE.resolved.analyticsOptIn,
        enabled: true,
        ...analyticsOptInPatch,
      },
    },
  },
  settings: SETTINGS_INITIAL_STATE,
  settingsPrivacy: {
    ...settingsPrivacyInitialState,
    ...privacy,
    consent: { ...settingsPrivacyInitialState.consent, ...privacy.consent },
  },
});

describe("lastSeenDeviceSelector", () => {
  it("should return the last seen device if the deviceModelId is valid", () => {
    validDeviceModelIds.forEach(deviceModelId => {
      const lastSeenDevice: State["settings"]["lastSeenDevice"] = {
        modelId: deviceModelId,
        deviceInfo: aDeviceInfoBuilder(),
        apps: [],
      };
      const state = {
        // eslint-disable-next-line @typescript-eslint/consistent-type-assertions
        ...({} as State),
        settings: {
          ...SETTINGS_INITIAL_STATE,
          lastSeenDevice,
        },
      };
      expect(lastSeenDeviceSelector(state)).toEqual(lastSeenDevice);
    });
  });

  it("should return null if the deviceModelId is invalid", () => {
    invalidDeviceModelIds.forEach(deviceModelId => {
      const lastSeenDevice: State["settings"]["lastSeenDevice"] = {
        // eslint-disable-next-line @typescript-eslint/consistent-type-assertions
        modelId: deviceModelId as DeviceModelId, // We might have invalid values in the store
        deviceInfo: aDeviceInfoBuilder(),
        apps: [],
      };
      const state = {
        // eslint-disable-next-line @typescript-eslint/consistent-type-assertions
        ...({} as State),
        settings: {
          ...SETTINGS_INITIAL_STATE,
          lastSeenDevice,
        },
      };

      expect(lastSeenDeviceSelector(state)).toBeNull();
    });
  });

  it("should return en-US when the locale is not set", () => {
    const state = {
      // eslint-disable-next-line @typescript-eslint/consistent-type-assertions
      ...({} as State),
      settings: {
        ...SETTINGS_INITIAL_STATE,
      },
      settingsLanguage: settingsLanguageInitialState,
    };
    expect(localeSelector(state)).toEqual("en-US");
  });

  it("should return fr-FR when the locale is set", () => {
    const state = {
      // eslint-disable-next-line @typescript-eslint/consistent-type-assertions
      ...({} as State),
      settings: {
        ...SETTINGS_INITIAL_STATE,
      },
      settingsLanguage: { ...settingsLanguageInitialState, locale: "fr-FR" },
    };
    expect(localeSelector(state)).toEqual("fr-FR");
  });

  it("should return en-US when the locale is set to OFAC locale", () => {
    const state = {
      // eslint-disable-next-line @typescript-eslint/consistent-type-assertions
      ...({} as State),
      settings: {
        ...SETTINGS_INITIAL_STATE,
      },
      settingsLanguage: { ...settingsLanguageInitialState, locale: "fa-AF" },
    };
    expect(localeSelector(state)).toEqual("en-US");
  });

  it("should fall back to the language when the region locale is unknown", () => {
    const state = {
      // eslint-disable-next-line @typescript-eslint/consistent-type-assertions
      ...({} as State),
      settings: {
        ...SETTINGS_INITIAL_STATE,
      },
      settingsLanguage: {
        ...settingsLanguageInitialState,
        language: "en" as const,
        locale: "xx-YY",
      },
    };
    expect(localeSelector(state)).toEqual("en");
  });
});

describe("languageSelector", () => {
  const buildState = (language: string | null): State => ({
    // eslint-disable-next-line @typescript-eslint/consistent-type-assertions
    ...({} as State),
    settings: SETTINGS_INITIAL_STATE,
    settingsLanguage: { ...settingsLanguageInitialState, language },
  });

  it.each([
    { case: "supported language", language: "fr", expected: "fr" },
    { case: "unsupported language", language: "xx", expected: "en" },
    { case: "missing language", language: null, expected: "en" },
  ])("should resolve to $expected for $case", ({ language, expected }) => {
    expect(languageSelector(buildState(language))).toBe(expected);
  });

  it("should return a stable primitive across calls (no new reference allocated)", () => {
    const state = buildState("fr");
    expect(languageSelector(state)).toBe(languageSelector(state));
  });
});

describe("INITIAL_STATE defaults", () => {
  it("should not hold the theme (it lives in settingsTheme)", () => {
    expect("theme" in SETTINGS_INITIAL_STATE).toBe(false);
  });
});

describe("action: purgeAnonymousUserNotifications", () => {
  it("should remove notifications older than cutoff but keep newer ones", () => {
    const now = new Date();
    const cutoff = getBrazeCampaignCutoff(now);

    const oldTimestamp = cutoff - 1;
    const newTimestamp = cutoff + 1;

    const state: SettingsState = {
      ...SETTINGS_INITIAL_STATE,
      anonymousUserNotifications: {
        a: oldTimestamp,
        b: newTimestamp,
        LNSUpsell: oldTimestamp,
      },
    };

    const newState = reducer(state, purgeExpiredAnonymousUserNotifications({ now }));

    expect(newState.anonymousUserNotifications).toEqual({
      b: newTimestamp,
      LNSUpsell: oldTimestamp,
    });
  });

  it("should keep all notifications if none are expired", () => {
    const now = new Date();
    const ts = now.getTime() - 1000;

    const state: SettingsState = {
      ...SETTINGS_INITIAL_STATE,
      anonymousUserNotifications: {
        a: ts,
        b: ts,
        LNSUpsell: ts,
      },
    };

    const newState = reducer(state, purgeExpiredAnonymousUserNotifications({ now }));

    expect(newState).toBe(state);
  });

  it("should keep LNSUpsell even if expired", () => {
    const now = new Date();
    const cutoff = getBrazeCampaignCutoff(now);
    const expired = cutoff - 1;

    const state: SettingsState = {
      ...SETTINGS_INITIAL_STATE,
      anonymousUserNotifications: {
        x: expired,
        LNSUpsell: expired,
      },
    };

    const newState = reducer(state, purgeExpiredAnonymousUserNotifications({ now }));

    expect(newState.anonymousUserNotifications).toEqual({
      LNSUpsell: expired,
    });
  });

  it("should return original state if anonymousUserNotifications is empty", () => {
    const now = new Date();
    const state: SettingsState = {
      ...SETTINGS_INITIAL_STATE,
      anonymousUserNotifications: {},
    };

    const newState = reducer(state, purgeExpiredAnonymousUserNotifications({ now }));

    expect(newState).toBe(state);
  });
});

describe("dismissed content cards", () => {
  describe("SET_DISMISSED_CONTENT_CARDS", () => {
    it("should store dismissed campaign id with timestamp", () => {
      const newState = reducer(
        SETTINGS_INITIAL_STATE,
        setDismissedContentCards({ id: "campaign-1", timestamp: 100 }),
      );

      expect(newState.dismissedContentCards).toEqual({ "campaign-1": 100 });
    });

    it("should merge with existing dismissed ids", () => {
      const state: SettingsState = {
        ...SETTINGS_INITIAL_STATE,
        dismissedContentCards: { "campaign-1": 100 },
      };

      const newState = reducer(
        state,
        setDismissedContentCards({ id: "campaign-2", timestamp: 200 }),
      );

      expect(newState.dismissedContentCards).toEqual({
        "campaign-1": 100,
        "campaign-2": 200,
      });
    });
  });

  describe("REMOVE_DISMISSED_CONTENT_CARDS", () => {
    it("should remove dismissed ids from the store", () => {
      const state: SettingsState = {
        ...SETTINGS_INITIAL_STATE,
        dismissedContentCards: {
          "campaign-1": 100,
          "campaign-2": 200,
        },
      };

      const newState = reducer(
        state,
        removeDismissedContentCards({ ids: ["campaign-1", "campaign-2"] }),
      );

      expect(newState.dismissedContentCards).toEqual({});
    });

    it("should return original state when ids is empty", () => {
      const state: SettingsState = {
        ...SETTINGS_INITIAL_STATE,
        dismissedContentCards: { "campaign-1": 100 },
      };

      const newState = reducer(state, removeDismissedContentCards({ ids: [] }));

      expect(newState).toBe(state);
    });

    it("should return original state when no ids match", () => {
      const state: SettingsState = {
        ...SETTINGS_INITIAL_STATE,
        dismissedContentCards: { "campaign-1": 100 },
      };

      const newState = reducer(state, removeDismissedContentCards({ ids: ["missing"] }));

      expect(newState).toBe(state);
    });
  });

  describe("CLEAR_DISMISSED_CONTENT_CARDS", () => {
    it("should remove dismissed ids older than cutoff but keep newer ones", () => {
      const now = new Date();
      const cutoff = getBrazeCampaignCutoff(now);

      const oldTimestamp = cutoff - 1;
      const newTimestamp = cutoff + 1;

      const state: SettingsState = {
        ...SETTINGS_INITIAL_STATE,
        dismissedContentCards: {
          expired: oldTimestamp,
          active: newTimestamp,
        },
      };

      const newState = reducer(state, clearDismissedContentCards({ now }));

      expect(newState.dismissedContentCards).toEqual({ active: newTimestamp });
    });

    it("should return original state when none are expired", () => {
      const now = new Date();
      const ts = now.getTime() - 1000;

      const state: SettingsState = {
        ...SETTINGS_INITIAL_STATE,
        dismissedContentCards: {
          a: ts,
          b: ts,
        },
      };

      const newState = reducer(state, clearDismissedContentCards({ now }));

      expect(newState).toBe(state);
    });

    it("should return original state when dismissedContentCards is empty", () => {
      const now = new Date();
      const state: SettingsState = {
        ...SETTINGS_INITIAL_STATE,
        dismissedContentCards: {},
      };

      const newState = reducer(state, clearDismissedContentCards({ now }));

      expect(newState).toBe(state);
    });
  });
});

describe("filterValidSettings", () => {
  it("should keep valid settings fields", () => {
    const importedSettings: Partial<SettingsState> = {
      counterValue: "EUR",
      orderAccounts: "name|asc",
      developerMode: true,
    };

    const filtered = filterValidSettings(importedSettings);

    expect(filtered).toEqual(importedSettings);
    expect(filtered.counterValue).toBe("EUR");
    expect(filtered.orderAccounts).toBe("name|asc");
    expect(filtered.developerMode).toBe(true);
  });

  it("should filter out language, locale and region (they live in settingsLanguage)", () => {
    const importedSettings = {
      counterValue: "EUR",
      language: "fr",
      locale: "fr-FR",
      region: "FR",
    };

    const filtered = filterValidSettings(importedSettings as Partial<SettingsState>);

    expect(filtered).toEqual({ counterValue: "EUR" });
  });

  it("should filter out unknown/obsolete fields like nftCollectionsStatusByNetwork", () => {
    const importedSettings = {
      counterValue: "USD",
      theme: "light",
      nftCollectionsStatusByNetwork: { ethereum: { someCollection: true } },
      someOtherUnknownField: "should be filtered",
    };

    const filtered = filterValidSettings(importedSettings as Partial<SettingsState>);

    expect(filtered.counterValue).toBe("USD");
    expect("theme" in filtered).toBe(false);
    expect("nftCollectionsStatusByNetwork" in filtered).toBe(false);
    expect("someOtherUnknownField" in filtered).toBe(false);
  });

  it("should handle empty object", () => {
    const filtered = filterValidSettings({});

    expect(filtered).toEqual({});
  });

  it("should handle mixed valid and invalid fields", () => {
    const importedSettings = {
      counterValue: "GBP",
      obsoleteField1: "value1",
      theme: "dark",
      obsoleteField2: { nested: "value" },
      orderAccounts: "name|asc",
    };

    const filtered = filterValidSettings(importedSettings as Partial<SettingsState>);

    expect(filtered.counterValue).toBe("GBP");
    expect("theme" in filtered).toBe(false);
    expect(filtered.orderAccounts).toBe("name|asc");
    expect("obsoleteField1" in filtered).toBe(false);
    expect("obsoleteField2" in filtered).toBe(false);
  });
});

describe("FETCH_SETTINGS action", () => {
  it("should filter out unknown fields when fetching settings", () => {
    const initialState = SETTINGS_INITIAL_STATE;
    const importedSettings = {
      ...SETTINGS_INITIAL_STATE,
      counterValue: "JPY",
      theme: "dark",
      nftCollectionsStatusByNetwork: { ethereum: {} },
      deprecatedField: "should be removed",
    };

    const action = {
      type: "FETCH_SETTINGS" as const,
      payload: importedSettings as Partial<SettingsState>,
    };
    const newState = reducer(initialState, action);

    expect(newState.counterValue).toBe("JPY");
    expect("theme" in newState).toBe(false);
    expect(newState.loaded).toBe(true);
    expect("nftCollectionsStatusByNetwork" in newState).toBe(false);
    expect("deprecatedField" in newState).toBe(false);
  });

  it("should preserve valid settings and filter invalid ones", () => {
    const initialState = SETTINGS_INITIAL_STATE;
    const importedSettings = {
      ...SETTINGS_INITIAL_STATE,
      counterValue: "CHF",
      orderAccounts: "name|asc",
      oldField: "removed",
      hideEmptyTokenAccounts: false,
    };

    const action = {
      type: "FETCH_SETTINGS" as const,
      payload: importedSettings as Partial<SettingsState>,
    };
    const newState = reducer(initialState, action);

    expect(newState.counterValue).toBe("CHF");
    expect(newState.orderAccounts).toBe("name|asc");
    expect(newState.developerMode).toBe(false);
    expect(newState.loaded).toBe(true);
    expect("oldField" in newState).toBe(false);
  });
});

describe("SAVE_SETTINGS and privacy fields", () => {
  it("should ignore privacy fields in SAVE_SETTINGS (they live in settingsPrivacy)", () => {
    const initialState = SETTINGS_INITIAL_STATE;
    const action = {
      type: "SAVE_SETTINGS" as const,
      payload: {
        shareAnalytics: true,
        analyticsConsentInfo: {
          consentDate: "2099-01-01T00:00:00.000Z",
          privacyPolicyVersion: 99,
        },
      } as unknown as Partial<SettingsState>,
    };
    const newState = reducer(initialState, action);

    expect(newState).toBe(initialState);
  });
});

describe("SAVE_SETTINGS action", () => {
  it("should filter out unknown fields when saving settings", () => {
    const initialState = SETTINGS_INITIAL_STATE;
    const settingsToSave = {
      counterValue: "AUD",
      nftCollectionsStatusByNetwork: { polygon: {} },
      theme: "light",
    };

    const action = {
      type: "SAVE_SETTINGS" as const,
      payload: settingsToSave as Partial<SettingsState>,
    };
    const newState = reducer(initialState, action);

    expect(newState.counterValue).toBe("AUD");
    expect("theme" in newState).toBe(false);
    expect("nftCollectionsStatusByNetwork" in newState).toBe(false);
  });
});

describe("trackingEnabledSelector", () => {
  const FIXED_NOW = new Date("2024-06-15T12:00:00.000Z");

  beforeAll(() => {
    jest.useFakeTimers();
  });

  afterAll(() => {
    jest.useRealTimers();
  });

  beforeEach(() => {
    jest.setSystemTime(FIXED_NOW);
  });

  it("should not track if consentDate is not set", () => {
    expect(
      trackingEnabledSelector(
        mockStateWithSettings({
          consent: { consentDate: null, privacyPolicyVersion: 1 },
        }),
      ),
    ).toBe(false);
  });

  it("should not track when privacyPolicyVersion is null even if consent date is set", () => {
    expect(
      trackingEnabledSelector(
        mockStateWithSettings({
          consent: { consentDate: FIXED_NOW.toISOString(), privacyPolicyVersion: null },
          analytics: true,
          personalizedRecommendations: true,
        }),
      ),
    ).toBe(false);
  });

  describe("opt-in analytics", () => {
    it("should track if consent is up to date and share toggles are on", () => {
      expect(
        trackingEnabledSelector(
          mockStateWithSettings({
            consent: { consentDate: FIXED_NOW.toISOString(), privacyPolicyVersion: 1 },
            analytics: true,
            personalizedRecommendations: true,
          }),
        ),
      ).toBe(true);
    });

    it("should not track on a major policyVersion bump", () => {
      expect(
        trackingEnabledSelector(
          mockStateWithSettings(
            {
              analytics: true,
              personalizedRecommendations: true,
              consent: { consentDate: FIXED_NOW.toISOString(), privacyPolicyVersion: "1.0" },
            },
            { params: { policyVersion: "2.0" } },
          ),
        ),
      ).toBe(false);
    });

    it("should still track on a minor policyVersion bump (privacy acknowledgement only)", () => {
      expect(
        trackingEnabledSelector(
          mockStateWithSettings(
            {
              analytics: true,
              personalizedRecommendations: true,
              consent: { consentDate: FIXED_NOW.toISOString(), privacyPolicyVersion: "1.0" },
            },
            { params: { policyVersion: "1.1" } },
          ),
        ),
      ).toBe(true);
    });

    it("should still track when remote policyVersion is invalid if stored consent is otherwise valid", () => {
      expect(
        trackingEnabledSelector(
          mockStateWithSettings(
            {
              analytics: true,
              personalizedRecommendations: true,
              consent: { consentDate: FIXED_NOW.toISOString(), privacyPolicyVersion: "1.0" },
            },
            { params: { policyVersion: "not-a-version" } },
          ),
        ),
      ).toBe(true);
    });
  });

  describe("opt-out analytics", () => {
    it("should not track even if consentDate is set and consent metadata is complete", () => {
      expect(
        trackingEnabledSelector(
          mockStateWithSettings({
            consent: { consentDate: FIXED_NOW.toISOString(), privacyPolicyVersion: 1 },
            analytics: false,
            personalizedRecommendations: false,
          }),
        ),
      ).toBe(false);
    });
  });

  describe("when analyticsOptIn feature flag is disabled (legacy)", () => {
    const legacyMockState = (privacy: PrivacyOverrides): State => ({
      ...({} as State),
      featureFlags: {
        ...FEATURE_FLAGS_INITIAL_STATE,
        resolved: {
          ...FEATURE_FLAGS_INITIAL_STATE.resolved,
          analyticsOptIn: {
            ...FEATURE_FLAGS_INITIAL_STATE.resolved.analyticsOptIn,
            enabled: false,
          },
        },
      },
      settings: SETTINGS_INITIAL_STATE,
      settingsPrivacy: {
        ...settingsPrivacyInitialState,
        ...privacy,
        consent: { ...settingsPrivacyInitialState.consent, ...privacy.consent },
      },
    });

    it("should track from share toggles without consent metadata", () => {
      expect(
        trackingEnabledSelector(
          legacyMockState({
            analytics: true,
            personalizedRecommendations: false,
          }),
        ),
      ).toBe(true);
    });

    it("should not track when both share toggles are off", () => {
      expect(
        trackingEnabledSelector(
          legacyMockState({
            consent: { consentDate: FIXED_NOW.toISOString(), privacyPolicyVersion: 1 },
            analytics: false,
            personalizedRecommendations: false,
          }),
        ),
      ).toBe(false);
    });
  });

  it("should fall back to share toggles when featureFlags state is missing", () => {
    expect(
      trackingEnabledSelector({
        ...({} as State),
        settings: SETTINGS_INITIAL_STATE,
        settingsPrivacy: {
          ...settingsPrivacyInitialState,
          analytics: true,
          personalizedRecommendations: false,
        },
      }),
    ).toBe(true);
  });
});

describe("counterValueCurrencySelector", () => {
  const buildState = (counterValue: string): State => ({
    // eslint-disable-next-line @typescript-eslint/consistent-type-assertions
    ...({} as State),
    settings: {
      ...SETTINGS_INITIAL_STATE,
      counterValue,
    },
  });

  it("resolves a fiat counter-value by ticker", () => {
    expect(counterValueCurrencySelector(buildState("EUR"))).toBe(getFiatCurrencyByTicker("EUR"));
  });

  it("resolves a crypto counter-value by Ledger id to the CryptoCurrency", () => {
    const btc = counterValueCurrencySelector(buildState("bitcoin"));
    expect(btc).toBe(getCryptoCurrencyById("bitcoin"));
    expect(btc.type).toBe("CryptoCurrency");

    const eth = counterValueCurrencySelector(buildState("ethereum"));
    expect(eth).toBe(getCryptoCurrencyById("ethereum"));
    expect(eth.type).toBe("CryptoCurrency");
  });

  it("falls back to USD for unknown values", () => {
    expect(counterValueCurrencySelector(buildState("not-a-currency"))).toBe(
      getFiatCurrencyByTicker("USD"),
    );
  });

  it("falls back to USD for OFAC-sanctioned tickers", () => {
    expect(counterValueCurrencySelector(buildState("RUB"))).toBe(getFiatCurrencyByTicker("USD"));
  });
});

describe("counterValueIdOf", () => {
  it("returns the Ledger id for crypto currencies", () => {
    expect(counterValueIdOf(getCryptoCurrencyById("bitcoin"))).toBe("bitcoin");
    expect(counterValueIdOf(getCryptoCurrencyById("ethereum"))).toBe("ethereum");
  });

  it("returns the ticker for fiat currencies", () => {
    expect(counterValueIdOf(getFiatCurrencyByTicker("EUR"))).toBe("EUR");
  });
});

describe("migrateLegacyCryptoCounterValue", () => {
  it("migrates legacy crypto tickers to Ledger ids", () => {
    expect(migrateLegacyCryptoCounterValue("BTC")).toBe("bitcoin");
    expect(migrateLegacyCryptoCounterValue("ETH")).toBe("ethereum");
  });

  it("leaves fiat tickers and already-migrated ids untouched", () => {
    expect(migrateLegacyCryptoCounterValue("USD")).toBe("USD");
    expect(migrateLegacyCryptoCounterValue("bitcoin")).toBe("bitcoin");
  });
});

describe("canPushDeviceIdsSelector", () => {
  const FIXED_NOW = new Date("2024-06-15T12:00:00.000Z");

  beforeAll(() => jest.useFakeTimers());
  afterAll(() => jest.useRealTimers());
  beforeEach(() => jest.setSystemTime(FIXED_NOW));

  const optedInSettings: PrivacyOverrides = {
    consent: { consentDate: FIXED_NOW.toISOString(), privacyPolicyVersion: 1 },
    analytics: true,
    personalizedRecommendations: true,
  };

  it("returns false when FF is off (regardless of user opt-in)", () => {
    expect(
      canPushDeviceIdsSelector(mockStateWithSettings(optedInSettings, { enabled: false })),
    ).toBe(false);
  });

  it("returns false when FF is on but user has not opted in", () => {
    expect(
      canPushDeviceIdsSelector(
        mockStateWithSettings({
          consent: { consentDate: FIXED_NOW.toISOString(), privacyPolicyVersion: 1 },
          analytics: false,
          personalizedRecommendations: false,
        }),
      ),
    ).toBe(false);
  });

  it("returns true only when FF is on and user has opted in", () => {
    expect(canPushDeviceIdsSelector(mockStateWithSettings(optedInSettings))).toBe(true);
  });
});

describe("getsupportedCountervalues", () => {
  const mockFiat = (ticker: string, name: string): FiatCurrency =>
    FiatCurrencySchema.parse({
      type: "FiatCurrency",
      id: ticker.toLowerCase(),
      ticker,
      name,
      symbol: ticker,
      units: [{ code: ticker, name, magnitude: 2, showAllDigits: false, prefixCode: false }],
    });

  it("appends BTC and ETH (possibleIntermediaries) to the fiat list", () => {
    const fiats = [mockFiat("USD", "US Dollar")];
    const result = getsupportedCountervalues(fiats);
    const tickers = result.map(r => r.value);
    expect(tickers).toContain("USD");
    expect(tickers).toContain(possibleIntermediaries[0].ticker); // BTC
    expect(tickers).toContain(possibleIntermediaries[1].ticker); // ETH
  });

  it("returns items sorted alphabetically by currency name", () => {
    const fiats = [mockFiat("ZAR", "Zzz Currency"), mockFiat("AAA", "Aaa Currency")];
    const result = getsupportedCountervalues(fiats);
    const names = result.map(r => r.currency.name);
    expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b)));
  });

  it("produces items with value, label, and currency fields", () => {
    const fiats = [mockFiat("EUR", "Euro")];
    const [item] = getsupportedCountervalues(fiats).filter(r => r.value === "EUR");
    expect(item.value).toBe("EUR");
    expect(item.label).toBe("Euro - EUR");
    expect(item.currency.ticker).toBe("EUR");
  });
});

describe("supportedCounterValuesSelector", () => {
  const mockFiat = (ticker: string, name: string): FiatCurrency =>
    FiatCurrencySchema.parse({
      type: "FiatCurrency",
      id: ticker.toLowerCase(),
      ticker,
      name,
      symbol: ticker,
      units: [{ code: ticker, name, magnitude: 2, showAllDigits: false, prefixCode: false }],
    });

  const buildStateWithFiats = (fiats: FiatCurrency[]): State => ({
    ...({} as State),
    supportedFiats: { fiats, fiatsReady: true },
  });

  it("derives the list from supportedFiats slice (not from settings)", () => {
    const fiats = [mockFiat("USD", "US Dollar"), mockFiat("EUR", "Euro")];
    const result = supportedCounterValuesSelector(buildStateWithFiats(fiats));
    const tickers = result.map(r => r.value);
    expect(tickers).toContain("USD");
    expect(tickers).toContain("EUR");
    expect(tickers).toContain(possibleIntermediaries[0].ticker);
    expect(tickers).toContain(possibleIntermediaries[1].ticker);
  });

  it("returns only BTC+ETH when no fiats are provided", () => {
    const result = supportedCounterValuesSelector(buildStateWithFiats([]));
    expect(result.map(r => r.value)).toEqual(getsupportedCountervalues([]).map(r => r.value));
  });
});

describe("filterValidSettings strips obsolete supportedCounterValues", () => {
  it("filters out the now-obsolete supportedCounterValues field", () => {
    const importedSettings = {
      counterValue: "USD",
      supportedCounterValues: [{ value: "USD", label: "US Dollar - USD", currency: {} }],
    };
    const filtered = filterValidSettings(importedSettings as Partial<SettingsState>);
    expect(filtered.counterValue).toBe("USD");
    expect("supportedCounterValues" in filtered).toBe(false);
  });
});
