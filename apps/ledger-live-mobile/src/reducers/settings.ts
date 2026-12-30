import { mapSourceFlowToReadOnlyModeExitSource } from "./mapSourceFlowToReadOnlyModeExitSource";
import {
  selectBlacklistedTokenIds,
  selectCurrenciesSettings,
  selectDoNotAskAgainSkipMemo,
  selectFilterTokenOperationsZeroAmount,
  selectHideEmptyTokenAccounts,
  selectHideSmallValueTokenOperations,
  type SettingsAssetManagementState,
} from "@domain/entity-settings-asset-management";
import { selectNotifications } from "@domain/entity-settings-notifications";
import {
  selectLanguage,
  selectLanguageIsSetByUser,
  selectLocale,
  settingsLanguageInitialState,
  type SettingsLanguageState,
} from "@features/platform-settings-language";
import {
  selectOsTheme,
  selectTheme,
  type OsTheme,
  type Theme,
} from "@features/platform-settings-theme";
import {
  selectAnalytics,
  selectBugReports,
  selectConsent,
  selectPersonalizedRecommendations,
} from "@features/platform-settings-privacy";
import { selectHideBalance, selectMevProtection } from "@domain/entity-settings-security";
import { handleActions, ReducerMap } from "redux-actions";
import type { Action } from "redux-actions";
import type { Currency } from "@domain/entity-currency";
import { type CryptoCurrency, findCryptoCurrencyById } from "@domain/entity-currency-crypto";
import type { Unit } from "@domain/entity-currency-unit";
import {
  getFiatCurrencyByTicker,
  findFiatCurrencyByTicker,
  isSanctionedFiatTicker,
  selectSupportedFiats,
} from "@domain/entity-currency-fiat";
import { getMockServerConfig } from "@features/platform-device-mock-server";
import { buildSupportedCounterValues } from "~/logic/buildSupportedCounterValues";
import { getEnv } from "@shared/env";
import { createSelector } from "~/context/selectors";
import { getAccountCurrency } from "@ledgerhq/live-common/account/helpers";
import type { AccountLike } from "@ledgerhq/types-live";
import { DeviceModelId } from "@ledgerhq/types-devices";
import type { CurrencySettings, SettingsState, State } from "./types";
import { currencySettingsDefaults } from "../helpers/CurrencySettingsDefaults";
import { getDefaultLanguageLocale, getDefaultLocale } from "../languages";
import { selectDustFilteringEnabled } from "@features/platform-feature-flags";
import { selectFeature } from "@shared/feature-flags";
import type {
  SettingsDismissBannerPayload,
  SettingsSetSimulateApolloDevicePayload,
  SettingsSetHideExperimentalHeaderPayload,
  SettingsImportPayload,
  SettingsSetHasInstalledAnyAppPayload,
  SettingsLastSeenDeviceInfoPayload,
  SettingsPayload,
  SettingsSetHasOrderedNanoPayload,
  SettingsSetLastConnectedDevicePayload,
  SettingsSetLastSeenCustomImagePayload,
  SettingsSetPairsPayload,
  SettingsSetPrivacyBiometricsPayload,
  SettingsSetPrivacyPayload,
  SettingsExitReadOnlyModeFromSourceFlowPayload,
  SettingsSetReadOnlyModePayload,
  SettingsSetSelectedTimeRangePayload,
  SettingsSetSensitiveAnalyticsPayload,
  SettingsSetDismissedDynamicCardsPayload,
  DangerouslyOverrideStatePayload,
  SettingsLastSeenDeviceLanguagePayload,
  SettingsCompleteOnboardingPayload,
  SettingsSetDateFormatPayload,
  SettingsSetDebugAppLevelDrawerOpenedPayload,
  SettingsSetHasBeenUpsoldProtectPayload,
  SettingsSetCustomImageTypePayload,
  SettingsSetGeneralTermsVersionAccepted,
  SettingsSetOnboardingHasDevicePayload,
  SettingsSetOnboardingTypePayload,
  SettingsSetKnownDeviceModelIdsPayload,
  SettingsSetClosedWithdrawBannerPayload,
  SettingsSetHasSeenAnalyticsOptInPrompt,
  SettingsSetDebugOsUpdateBannerMode,
  SettingsSetMockServerSettingsPayload,
  SettingsSetDismissedContentCardsPayload,
  SettingsClearDismissedContentCardsPayload,
  SettingsAddStarredMarketcoinsPayload,
  SettingsRemoveStarredMarketcoinsPayload,
  SettingsSetFromLedgerSyncOnboardingPayload,
  SettingsSetHasBeenRedirectedToPostOnboardingPayload,
  SettingsSetIsRebornPayload,
  SettingsIsOnboardingFlowPayload,
  SettingsIsOnboardingFlowReceiveSuccessPayload,
  SettingsIsPostOnboardingFlowPayload,
  SettingsSetHasDismissedContactsFeatureIntroductionPayload,
  SettingsSetProductTourCompletedPayload,
  SettingsSetHasSeenQ2WalletV4TourPayload,
  SettingsSetHasSeenQ3WalletV4TourPayload,
  SettingsSetHasClickedRecoverPayload,
} from "../actions/types";
import { SettingsActionTypes } from "../actions/types";
import {
  DEFAULT_COUNTERVALUE_TICKER,
  selectCounterValue,
} from "@features/platform-settings-currency";
import { isTrackingEnabled } from "@features/flow-analytics-consent";

export const INITIAL_STATE: SettingsState = {
  privacy: null,
  pairExchanges: {},
  selectedTimeRange: "day",
  orderAccounts: "balance|desc",
  hasCompletedCustomImageFlow: false,
  hasCompletedOnboarding: false,
  onboardingCompletionDate: null,
  hasInstalledAnyApp: true,
  // readOnlyModeEnabled: !Config.DISABLE_READ_ONLY,
  readOnlyModeEnabled: true,
  hasOrderedNano: false,
  graphCountervalueFirst: true,
  simulateApolloDevice: false,
  hideExperimentalHeader: false,
  dismissedBanners: [],
  customLockScreenType: null,
  lastSeenCustomImage: {
    size: 0,
    hash: "",
  },
  dismissedDynamicCards: [],
  seenDevices: [],
  knownDeviceModelIds: {
    blue: false,
    nanoS: false,
    nanoSP: false,
    nanoX: false,
    stax: false,
    europa: false,
    apex: false,
  },
  lastConnectedDevice: null,
  sensitiveAnalytics: false,
  onboardingHasDevice: null,
  isReborn: null,
  debugAppLevelDrawerOpened: false,
  dateFormat: "default",
  hasBeenUpsoldProtect: true, // will be set to false at the end of an onboarding, not false by default to avoid upsell for existing users
  hasBeenRedirectedToPostOnboarding: true, // will be set to false at the end of an onboarding, not false by default to avoid redirection for existing users
  onboardingType: null,
  depositFlow: {
    hasClosedWithdrawBanner: false,
  },
  hasSeenAnalyticsOptInPrompt: false,
  debugOsUpdateBannerMode: "off",
  developerToolsUnlocked: false,
  mockServer: { enabled: false, url: "", token: "" },
  dismissedContentCards: {},
  starredMarketCoins: [],
  fromLedgerSyncOnboarding: false,
  isOnboardingFlow: false,
  isOnboardingFlowReceiveSuccess: false,
  isPostOnboardingFlow: false,
  generalTermsVersionAccepted: undefined,
  hasDismissedContactsFeatureIntroduction: false,
  productTourCompleted: false,
  hasSeenQ2WalletV4Tour: false,
  hasSeenQ3WalletV4Tour: false,
  hasClickedRecover: false,
  deprecationDoNotRemind: [],
};

const pairHash = (from: { ticker: string }, to: { ticker: string }) =>
  `${from.ticker}_${to.ticker}`;

/**
 * Filters imported settings to only include valid SettingsState keys.
 * This prevents unknown/obsolete fields (like nftCollectionsStatusByNetwork) from being imported.
 */
function isValidSettingsKey(key: string): key is keyof SettingsState {
  return key in INITIAL_STATE;
}

export function filterValidSettings(
  importedSettings: SettingsImportPayload,
): Partial<SettingsState> {
  const validKeys = new Set<string>(Object.keys(INITIAL_STATE));

  return Object.fromEntries(
    Object.entries(importedSettings ?? {}).filter(
      ([key]) => validKeys.has(key) && isValidSettingsKey(key),
    ),
  ) as Partial<SettingsState>;
}

const handlers: ReducerMap<SettingsState, SettingsPayload> = {
  [SettingsActionTypes.SETTINGS_IMPORT]: (state, action) => {
    const payload = (action as Action<SettingsImportPayload>).payload;
    const filteredPayload = filterValidSettings(payload);
    return {
      ...state,
      ...filteredPayload,
      ...(filteredPayload.selectedTimeRange === undefined && { selectedTimeRange: "day" }),
    };
  },

  [SettingsActionTypes.SETTINGS_SET_PRIVACY]: (state, action) => ({
    ...state,
    privacy: {
      ...state.privacy,
      ...(action as Action<SettingsSetPrivacyPayload>).payload,
    },
  }),

  [SettingsActionTypes.SETTINGS_SET_PRIVACY_BIOMETRICS]: (state, action) => ({
    ...state,
    privacy: {
      ...state.privacy,
      hasPassword: state.privacy?.hasPassword || false,
      biometricsEnabled: (action as Action<SettingsSetPrivacyBiometricsPayload>).payload,
    },
  }),

  [SettingsActionTypes.SETTINGS_DISABLE_PRIVACY]: (state: SettingsState) => ({
    ...state,
    privacy: {
      ...state.privacy,
      hasPassword: false,
      biometricsEnabled: false,
    },
  }),

  [SettingsActionTypes.SETTINGS_SET_PAIRS]: (state, action) => {
    const copy = { ...state };
    copy.pairExchanges = { ...copy.pairExchanges };
    const {
      payload: { pairs },
    } = action as Action<SettingsSetPairsPayload>;
    for (const { to, from, exchange } of pairs) {
      copy.pairExchanges[pairHash(from, to)] = exchange;
    }

    return copy;
  },

  [SettingsActionTypes.SETTINGS_SET_SELECTED_TIME_RANGE]: (state, action) => ({
    ...state,
    selectedTimeRange: (action as Action<SettingsSetSelectedTimeRangePayload>).payload,
  }),

  [SettingsActionTypes.SETTINGS_COMPLETE_CUSTOM_IMAGE_FLOW]: state => ({
    ...state,
    hasCompletedCustomImageFlow: true,
  }),

  [SettingsActionTypes.SET_LAST_SEEN_CUSTOM_IMAGE]: (state, action) => ({
    ...state,
    lastSeenCustomImage: {
      size: (action as Action<SettingsSetLastSeenCustomImagePayload>).payload.imageSize,
      hash: (action as Action<SettingsSetLastSeenCustomImagePayload>).payload.imageHash,
    },
  }),

  [SettingsActionTypes.SETTINGS_COMPLETE_ONBOARDING]: (state, action) => {
    const payload = (action as Action<SettingsCompleteOnboardingPayload>).payload;
    return {
      ...state,
      hasCompletedOnboarding: payload === false ? payload : true,
      onboardingCompletionDate: payload === false ? null : new Date().toISOString(),
    };
  },

  [SettingsActionTypes.SETTINGS_ADD_COMPLETION_DATE]: state => {
    return {
      ...state,
      onboardingCompletionDate: new Date().toISOString(),
    };
  },

  [SettingsActionTypes.SETTINGS_SET_IS_ONBOARDING_FlOW]: (state, action) => {
    const payload = (action as Action<SettingsIsOnboardingFlowPayload>).payload;
    return {
      ...state,
      isOnboardingFlow: !!payload,
    };
  },

  [SettingsActionTypes.SETTINGS_SET_IS_ONBOARDING_FlOW_RECEIVE_SUCCESS]: (state, action) => {
    const payload = (action as Action<SettingsIsOnboardingFlowReceiveSuccessPayload>).payload;
    return {
      ...state,
      isOnboardingFlowReceiveSuccess: !!payload,
    };
  },

  [SettingsActionTypes.SETTINGS_SET_IS_POST_ONBOARDING_FlOW]: (state, action) => {
    const payload = (action as Action<SettingsIsPostOnboardingFlowPayload>).payload;
    return {
      ...state,
      isPostOnboardingFlow: !!payload,
    };
  },

  [SettingsActionTypes.SETTINGS_SET_HAS_INSTALLED_ANY_APP]: (state, action) => ({
    ...state,
    hasInstalledAnyApp: (action as Action<SettingsSetHasInstalledAnyAppPayload>).payload,
  }),

  [SettingsActionTypes.SETTINGS_SET_READONLY_MODE]: (state, action) => {
    const next = (action as Action<SettingsSetReadOnlyModePayload>).payload;
    if (!state.readOnlyModeEnabled && next) {
      return state;
    }
    return {
      ...state,
      readOnlyModeEnabled: next,
    };
  },

  [SettingsActionTypes.SETTINGS_EXIT_READONLY_MODE]: state =>
    state.readOnlyModeEnabled ? { ...state, readOnlyModeEnabled: false } : state,

  [SettingsActionTypes.SETTINGS_EXIT_READONLY_MODE_FROM_SOURCE_FLOW]: (state, action) => {
    if (!state.readOnlyModeEnabled) {
      return state;
    }
    const sourceFlow = (action as Action<SettingsExitReadOnlyModeFromSourceFlowPayload>).payload;
    const exitSource = mapSourceFlowToReadOnlyModeExitSource(sourceFlow, state.isOnboardingFlow);
    return exitSource === null ? state : { ...state, readOnlyModeEnabled: false };
  },

  [SettingsActionTypes.SETTINGS_FORCE_SET_READONLY_MODE]: (state, action) => ({
    ...state,
    readOnlyModeEnabled: (action as Action<SettingsSetReadOnlyModePayload>).payload,
  }),

  [SettingsActionTypes.SETTINGS_SWITCH_COUNTERVALUE_FIRST]: state => ({
    ...state,
    graphCountervalueFirst: !state.graphCountervalueFirst,
  }),

  [SettingsActionTypes.SETTINGS_SET_SIMULATE_APOLLO_DEVICE]: (state, action) => ({
    ...state,
    simulateApolloDevice: (action as Action<SettingsSetSimulateApolloDevicePayload>).payload,
  }),

  [SettingsActionTypes.SETTINGS_SET_HIDE_EXPERIMENTAL_HEADER]: (state, action) => ({
    ...state,
    hideExperimentalHeader: (action as Action<SettingsSetHideExperimentalHeaderPayload>).payload,
  }),

  [SettingsActionTypes.SETTINGS_DISMISS_BANNER]: (state, action) => ({
    ...state,
    dismissedBanners: [
      ...state.dismissedBanners,
      (action as Action<SettingsDismissBannerPayload>).payload,
    ],
  }),

  [SettingsActionTypes.DANGEROUSLY_OVERRIDE_STATE]: (state, action): SettingsState => ({
    ...state,
    ...(action as Action<DangerouslyOverrideStatePayload>).payload.settings,
  }),

  [SettingsActionTypes.SETTINGS_SET_DISMISSED_DYNAMIC_CARDS]: (state, action) => ({
    ...state,
    dismissedDynamicCards: Array.from(
      new Set((action as Action<SettingsSetDismissedDynamicCardsPayload>).payload),
    ),
  }),

  [SettingsActionTypes.LAST_SEEN_DEVICE_INFO]: (state, action) => {
    const { payload } = action as Action<SettingsLastSeenDeviceInfoPayload>;
    return {
      ...state,
      seenDevices: state.seenDevices
        .filter(d => d.modelId !== payload.modelId)
        .concat({ ...state.seenDevices.at(-1), ...payload }),
      knownDeviceModelIds: {
        ...state.knownDeviceModelIds,
        [payload.modelId]: true,
      },
    };
  },

  [SettingsActionTypes.SET_KNOWN_DEVICE_MODEL_IDS]: (state, action) => ({
    ...state,
    knownDeviceModelIds: {
      ...state.knownDeviceModelIds,
      ...(action as Action<SettingsSetKnownDeviceModelIdsPayload>).payload,
    },
  }),

  [SettingsActionTypes.SET_CUSTOM_IMAGE_TYPE]: (state, action) => ({
    ...state,
    customLockScreenType: (action as Action<SettingsSetCustomImageTypePayload>).payload
      .customLockScreenType,
  }),

  [SettingsActionTypes.LAST_SEEN_DEVICE_LANGUAGE_ID]: (state, action) => {
    const lastSeenDevice = state.seenDevices.at(-1);
    if (!lastSeenDevice) return state;
    const payload = (action as Action<SettingsLastSeenDeviceLanguagePayload>).payload;
    return {
      ...state,
      seenDevices: state.seenDevices.slice(0, -1).concat({
        ...lastSeenDevice,
        deviceInfo: { ...lastSeenDevice.deviceInfo, languageId: payload },
      }),
    };
  },

  [SettingsActionTypes.SET_LAST_CONNECTED_DEVICE]: (state, action) => {
    const device = (action as Action<SettingsSetLastConnectedDevicePayload>).payload;
    return {
      ...state,
      lastConnectedDevice: device,
      knownDeviceModelIds: device
        ? { ...state.knownDeviceModelIds, [device.modelId]: true }
        : state.knownDeviceModelIds,
    };
  },

  [SettingsActionTypes.SET_HAS_ORDERED_NANO]: (state, action) => ({
    ...state,
    hasOrderedNano: (action as Action<SettingsSetHasOrderedNanoPayload>).payload,
  }),

  [SettingsActionTypes.SET_SENSITIVE_ANALYTICS]: (state, action) => ({
    ...state,
    sensitiveAnalytics: (action as Action<SettingsSetSensitiveAnalyticsPayload>).payload,
  }),

  [SettingsActionTypes.SET_ONBOARDING_HAS_DEVICE]: (state, action) => ({
    ...state,
    onboardingHasDevice: (action as Action<SettingsSetOnboardingHasDevicePayload>).payload,
  }),

  [SettingsActionTypes.SET_IS_REBORN]: (state, action) => ({
    ...state,
    isReborn: (action as Action<SettingsSetIsRebornPayload>).payload,
  }),

  [SettingsActionTypes.SET_ONBOARDING_TYPE]: (state, action) => ({
    ...state,
    onboardingType: (action as Action<SettingsSetOnboardingTypePayload>).payload,
  }),

  [SettingsActionTypes.SET_CLOSED_WITHDRAW_BANNER]: (state, action) => ({
    ...state,
    depositFlow: {
      ...state.depositFlow,
      hasClosedWithdrawBanner: (action as Action<SettingsSetClosedWithdrawBannerPayload>).payload,
    },
  }),

  [SettingsActionTypes.SETTINGS_SET_DATE_FORMAT]: (state, action) => ({
    ...state,
    dateFormat: (action as Action<SettingsSetDateFormatPayload>).payload,
  }),

  [SettingsActionTypes.SET_DEBUG_APP_LEVEL_DRAWER_OPENED]: (state, action) => ({
    ...state,
    debugAppLevelDrawerOpened: (action as Action<SettingsSetDebugAppLevelDrawerOpenedPayload>)
      .payload,
  }),

  [SettingsActionTypes.SET_HAS_BEEN_UPSOLD_PROTECT]: (state, action) => ({
    ...state,
    hasBeenUpsoldProtect: (action as Action<SettingsSetHasBeenUpsoldProtectPayload>).payload,
  }),
  [SettingsActionTypes.SET_HAS_BEEN_REDIRECTED_TO_POST_ONBOARDING]: (state, action) => ({
    ...state,
    hasBeenRedirectedToPostOnboarding: (
      action as Action<SettingsSetHasBeenRedirectedToPostOnboardingPayload>
    ).payload,
  }),
  [SettingsActionTypes.SET_GENERAL_TERMS_VERSION_ACCEPTED]: (state, action) => ({
    ...state,
    generalTermsVersionAccepted: (action as Action<SettingsSetGeneralTermsVersionAccepted>).payload,
  }),
  [SettingsActionTypes.SET_HAS_SEEN_ANALYTICS_OPT_IN_PROMPT]: (state, action) => ({
    ...state,
    hasSeenAnalyticsOptInPrompt: (action as Action<SettingsSetHasSeenAnalyticsOptInPrompt>).payload,
  }),
  [SettingsActionTypes.SET_DEBUG_OS_UPDATE_BANNER_MODE]: (state, action) => ({
    ...state,
    debugOsUpdateBannerMode: (action as Action<SettingsSetDebugOsUpdateBannerMode>).payload,
  }),
  [SettingsActionTypes.UNLOCK_DEVELOPER_TOOLS]: state => ({
    ...state,
    developerToolsUnlocked: true,
  }),
  [SettingsActionTypes.SET_MOCK_SERVER_SETTINGS]: (state, action) => ({
    ...state,
    mockServer: (action as Action<SettingsSetMockServerSettingsPayload>).payload,
  }),
  [SettingsActionTypes.SET_DISMISSED_CONTENT_CARD]: (state, action) => ({
    ...state,
    dismissedContentCards: {
      ...state.dismissedContentCards,
      ...(action as Action<SettingsSetDismissedContentCardsPayload>).payload,
    },
  }),
  [SettingsActionTypes.CLEAR_DISMISSED_CONTENT_CARDS]: (state, action) => {
    const { payload } = action as Action<SettingsClearDismissedContentCardsPayload>;
    const currentDismissedContentCards = state.dismissedContentCards || {};
    const entries = Object.entries(currentDismissedContentCards);
    const filteredEntries = entries.filter(([key]) => !payload?.includes(key));
    const dismissedContentCards = filteredEntries.reduce(
      (obj, [key, value]) => ({ ...obj, [key]: value }),
      {},
    );

    return {
      ...state,
      dismissedContentCards,
    };
  },

  [SettingsActionTypes.SET_LEDGER_SYNC_ONBOARDING]: (state, action) => ({
    ...state,
    fromLedgerSyncOnboarding: (action as Action<SettingsSetFromLedgerSyncOnboardingPayload>)
      .payload,
  }),

  [SettingsActionTypes.ADD_STARRED_MARKET_COINS]: (state, action) => ({
    ...state,
    starredMarketCoins: [
      ...state.starredMarketCoins,
      (action as Action<SettingsAddStarredMarketcoinsPayload>).payload,
    ],
  }),

  [SettingsActionTypes.REMOVE_STARRED_MARKET_COINS]: (state, action) => ({
    ...state,
    starredMarketCoins: state.starredMarketCoins.filter(
      id => id !== (action as Action<SettingsRemoveStarredMarketcoinsPayload>).payload,
    ),
  }),

  [SettingsActionTypes.DEPRECATION_DO_NOT_REMIND]: (state: SettingsState, { payload }) => {
    return {
      ...state,
      deprecationDoNotRemind: [...state.deprecationDoNotRemind, payload as string],
    };
  },

  [SettingsActionTypes.SET_HAS_DISMISSED_CONTACTS_FEATURE_INTRODUCTION]: (state, action) => ({
    ...state,
    hasDismissedContactsFeatureIntroduction: (
      action as Action<SettingsSetHasDismissedContactsFeatureIntroductionPayload>
    ).payload,
  }),

  [SettingsActionTypes.SET_PRODUCT_TOUR_COMPLETED]: (state, action) => ({
    ...state,
    productTourCompleted: (action as Action<SettingsSetProductTourCompletedPayload>).payload,
  }),

  [SettingsActionTypes.SET_HAS_SEEN_Q2_WALLET_V4_TOUR]: (state, action) => ({
    ...state,
    hasSeenQ2WalletV4Tour: (action as Action<SettingsSetHasSeenQ2WalletV4TourPayload>).payload,
  }),

  [SettingsActionTypes.SET_HAS_SEEN_Q3_WALLET_V4_TOUR]: (state, action) => ({
    ...state,
    hasSeenQ3WalletV4Tour: (action as Action<SettingsSetHasSeenQ3WalletV4TourPayload>).payload,
  }),

  [SettingsActionTypes.SET_HAS_CLICKED_RECOVER]: (state, action) => ({
    ...state,
    hasClickedRecover: (action as Action<SettingsSetHasClickedRecoverPayload>).payload,
  }),
};

export default handleActions<SettingsState, SettingsPayload>(handlers, INITIAL_STATE);

export const settingsStoreSelector = (state: State): SettingsState => state.settings;

// The persisted counterValue identifies fiats by ticker and cryptos by Ledger id.
export const counterValueIdOf = (currency: Currency): string =>
  currency.type === "CryptoCurrency" ? currency.id : currency.ticker;

// One-time migration: legacy persisted crypto counterValues were stored as ticker.
const LEGACY_CRYPTO_COUNTERVALUE_TICKER_TO_ID: Record<string, string> = {
  BTC: "bitcoin",
  ETH: "ethereum",
};
export const migrateLegacyCryptoCounterValue = (counterValue: string): string =>
  LEGACY_CRYPTO_COUNTERVALUE_TICKER_TO_ID[counterValue] ?? counterValue;

const LEGACY_DAI_V2_FAVORITE_ID = "ethereum/erc20/dai_stablecoin_v2_0";
const DAI_MARKET_ID = "dai";

export const migrateLegacyStarredMarketCoins = (starredMarketCoins: readonly string[]): string[] =>
  Array.from(
    new Set(starredMarketCoins.map(id => (id === LEGACY_DAI_V2_FAVORITE_ID ? DAI_MARKET_ID : id))),
  );

const counterValueCurrencyOf = (counterValue: string): Currency => {
  if (isSanctionedFiatTicker(counterValue))
    return getFiatCurrencyByTicker(DEFAULT_COUNTERVALUE_TICKER);
  return (
    findFiatCurrencyByTicker(counterValue) ||
    findCryptoCurrencyById(counterValue) ||
    getFiatCurrencyByTicker(DEFAULT_COUNTERVALUE_TICKER)
  );
};

export const counterValueCurrencySelector = createSelector(
  (state: State) => selectCounterValue(state),
  counterValueCurrencyOf,
);

const defaultCurrencySettingsForCurrency: (_: Currency) => CurrencySettings = crypto => {
  const defaults = currencySettingsDefaults(crypto);
  return {
    confirmationsNb: defaults.confirmationsNb ? defaults.confirmationsNb.def : 0,
    unit: defaults.unit,
  };
};
export const currencySettingsSelector = (
  state: Pick<SettingsAssetManagementState, "currenciesSettings">,
  {
    currency,
  }: {
    currency: Currency;
  },
) => {
  const currencySettings = Object.keys(state.currenciesSettings)?.includes(currency.ticker)
    ? state.currenciesSettings[currency.ticker]
    : {};

  return {
    ...defaultCurrencySettingsForCurrency(currency),
    ...currencySettings,
  };
};

export const unitForCurrencySelector = (
  state: State,
  {
    currency,
  }: {
    currency: CryptoCurrency;
  },
): Unit => {
  const obj = selectCurrenciesSettings(state)[currency.ticker];
  if (obj?.unit) return obj.unit;
  const defs = currencySettingsDefaults(currency);
  return defs.unit;
};

export const accountUnitSelector = (state: State, account: AccountLike): Unit => {
  if (account.type === "Account") {
    return unitForCurrencySelector(state, account);
  } else {
    return account.token.units[0];
  }
};

export const privacySelector = createSelector(settingsStoreSelector, s => s.privacy);
export const reportErrorsEnabledSelector = (state: State) => selectBugReports(state);
export const analyticsEnabledSelector = (state: State) => selectAnalytics(state);
export const personalizedRecommendationsEnabledSelector = (state: State) =>
  selectPersonalizedRecommendations(state);
export const trackingEnabledSelector = (state: State) =>
  isTrackingEnabled({
    analytics: selectAnalytics(state),
    personalizedRecommendations: selectPersonalizedRecommendations(state),
    consent: selectConsent(state),
    analyticsOptIn: state.featureFlags?.resolved?.analyticsOptIn,
  });
export const canPushDeviceIdsSelector = (state: State) =>
  !!selectFeature(state, "analyticsOptIn")?.enabled && trackingEnabledSelector(state);
export const lastSeenCustomImageSelector = createSelector(
  settingsStoreSelector,
  s => s.lastSeenCustomImage,
);
export const currencySettingsForAccountSelector = (
  s: Pick<SettingsAssetManagementState, "currenciesSettings">,
  {
    account,
  }: {
    account: AccountLike;
  },
) =>
  currencySettingsSelector(s, {
    currency: getAccountCurrency(account),
  });

export const confirmationsNbForCurrencySelector = (
  state: State,
  {
    currency,
  }: {
    currency: CryptoCurrency;
  },
): number => {
  const obj = selectCurrenciesSettings(state)[currency.ticker];
  if (obj?.confirmationsNb !== undefined) return obj.confirmationsNb;
  const defs = currencySettingsDefaults(currency);
  return defs.confirmationsNb ? defs.confirmationsNb.def : 0;
};
export const selectedTimeRangeSelector = (state: State) => state.settings.selectedTimeRange;
export const orderAccountsSelector = (state: State) => state.settings.orderAccounts;
export const hasCompletedCustomImageFlowSelector = (state: State) =>
  state.settings.hasCompletedCustomImageFlow;
export const hasCompletedOnboardingSelector = (state: State) =>
  state.settings.hasCompletedOnboarding;
export const onboardingCompletionDateSelector = (state: State) =>
  state.settings.onboardingCompletionDate;
export const isOnboardingFlowSelector = (state: State) => state.settings.isOnboardingFlow;
export const isOnboardingFlowReceiveSuccessSelector = (state: State) =>
  state.settings.isOnboardingFlowReceiveSuccess;
export const isPostOnboardingFlowSelector = (state: State) => state.settings.isPostOnboardingFlow;
export const hasInstalledAnyAppSelector = (state: State) => state.settings.hasInstalledAnyApp;
export const countervalueFirstSelector = (state: State) => state.settings.graphCountervalueFirst;
export const readOnlyModeEnabledSelector = (state: State) => state.settings.readOnlyModeEnabled;
export const blacklistedTokenIdsSelector = (state: State) => selectBlacklistedTokenIds(state);
export const exportSettingsSelector = createSelector(
  counterValueCurrencySelector,
  () => getEnv("MANAGER_DEV_MODE"),
  selectCurrenciesSettings,
  state => state.settings.pairExchanges,
  (counterValueCurrency, developerModeEnabled, currenciesSettings, pairExchanges) => ({
    counterValue: counterValueCurrency.ticker,
    currenciesSettings,
    pairExchanges,
    developerModeEnabled,
  }),
);
export const hideEmptyTokenAccountsEnabledSelector = (state: State) =>
  selectHideEmptyTokenAccounts(state);
export const simulateApolloDeviceSelector = (state: State) => state.settings.simulateApolloDevice;
export const filterTokenOperationsZeroAmountEnabledSelector = (state: State) =>
  selectFilterTokenOperationsZeroAmount(state);
export const hideSmallValueTokenOperationsEnabledSelector = (state: State) =>
  selectHideSmallValueTokenOperations(state);
export const hideSmallValueTokenOperationsFeatureEnabledSelector = (state: State) =>
  selectDustFilteringEnabled(state, "mobile");
export const hideSmallValueTokenOperationsEffectiveSelector = (state: State) =>
  hideSmallValueTokenOperationsFeatureEnabledSelector(state) &&
  hideSmallValueTokenOperationsEnabledSelector(state);
export const hideExperimentalHeaderSelector = (state: State) =>
  state.settings.hideExperimentalHeader;
export const dismissedBannersSelector = (state: State) => state.settings.dismissedBanners;
export const dismissedDynamicCardsSelector = (state: State) => state.settings.dismissedDynamicCards;
export const discreetModeSelector = (state: State): boolean => selectHideBalance(state);

export const themeSelector = (state: State) => selectTheme(state);
export const osThemeSelector = (state: State) => selectOsTheme(state);

/**
 * Selector that computes the resolved theme based on user preference and OS theme.
 * If theme is "system", it returns the OS theme (defaulting to "dark" if not available).
 * Otherwise, it returns the user's explicit theme choice.
 */
export const resolvedThemeSelector = createSelector(
  themeSelector,
  osThemeSelector,
  (theme: Theme, osTheme: OsTheme | null): "light" | "dark" => {
    if (theme === "system") {
      return osTheme === "light" ? "light" : "dark";
    }
    return theme === "light" ? "light" : "dark";
  },
);
/** The state the language slice starts with: the system language and locale, as before the move. */
export const initialSettingsLanguageState = (): SettingsLanguageState => ({
  ...settingsLanguageInitialState,
  language: getDefaultLanguageLocale(),
  locale: getDefaultLocale(),
});

export const languageSelector = (state: State) =>
  selectLanguage(state) || getDefaultLanguageLocale();
export const languageIsSetByUserSelector = (state: State) => selectLanguageIsSetByUser(state);
export const localeSelector = (state: State) => selectLocale(state) || getDefaultLocale();
export const knownDeviceModelIdsSelector = (state: State) => state.settings.knownDeviceModelIds;
export const customImageTypeSelector = (state: State) => state.settings.customLockScreenType;

export const seenDevicesSelector = (state: State) => state.settings.seenDevices;
export const lastSeenDeviceSelector = (state: State) => {
  const lastSeenDevice = state.settings.seenDevices.at(-1);
  if (!lastSeenDevice || !Object.values(DeviceModelId).includes(lastSeenDevice?.modelId))
    return null;
  return lastSeenDevice;
};

export const lastConnectedDeviceSelector = (state: State) => {
  const { lastConnectedDevice } = state.settings;
  if (!lastConnectedDevice || !Object.values(DeviceModelId).includes(lastConnectedDevice?.modelId))
    return null;
  return lastConnectedDevice;
};

export const hasOrderedNanoSelector = (state: State) => state.settings.hasOrderedNano;
export const sensitiveAnalyticsSelector = (state: State) => state.settings.sensitiveAnalytics;
export const onboardingHasDeviceSelector = (state: State) => state.settings.onboardingHasDevice;
export const isRebornSelector = (state: State) => state.settings.isReborn;
export const onboardingTypeSelector = (state: State) => state.settings.onboardingType;
export const hasClosedWithdrawBannerSelector = (state: State) =>
  state.settings.depositFlow.hasClosedWithdrawBanner;
export const notificationsSelector = (state: State) => selectNotifications(state);
export const dateFormatSelector = (state: State) => state.settings.dateFormat;
export const debugAppLevelDrawerOpenedSelector = (state: State) =>
  state.settings.debugAppLevelDrawerOpened;
/* NB: Protect is the former codename for Ledger Recover */
export const hasBeenUpsoldProtectSelector = (state: State) => state.settings.hasBeenUpsoldProtect;
export const hasBeenRedirectedToPostOnboardingSelector = (state: State) =>
  state.settings.hasBeenRedirectedToPostOnboarding;
export const generalTermsVersionAcceptedSelector = (state: State) =>
  state.settings.generalTermsVersionAccepted;
export const supportedCounterValuesSelector = createSelector(
  selectSupportedFiats,
  buildSupportedCounterValues,
);
export const hasSeenAnalyticsOptInPromptSelector = (state: State) =>
  state.settings.hasSeenAnalyticsOptInPrompt;
export const developerToolsUnlockedSelector = (state: State) =>
  state.settings.developerToolsUnlocked;
export const debugOsUpdateBannerModeSelector = (state: State) =>
  state.settings.debugOsUpdateBannerMode;
export const mockServerSettingsSelector = (state: State) => state.settings.mockServer;
export const mockServerConfigSelector = createSelector(
  mockServerSettingsSelector,
  getMockServerConfig,
);
export const isMockServerEnabledSelector = createSelector(
  mockServerConfigSelector,
  config => config !== null,
);
export const dismissedContentCardsSelector = (state: State) => state.settings.dismissedContentCards;
export const isFromLedgerSyncOnboardingSelector = (state: State) =>
  state.settings.fromLedgerSyncOnboarding;

export const starredMarketCoinsSelector = (state: State) => state.settings.starredMarketCoins;

export const mevProtectionSelector = (state: State) => selectMevProtection(state);
export const hasDismissedContactsFeatureIntroductionSelector = (state: State) =>
  state.settings.hasDismissedContactsFeatureIntroduction;

export const doNotAskAgainSkipMemoSelector = (state: State) => selectDoNotAskAgainSkipMemo(state);
export const productTourCompletedSelector = (state: State) => state.settings.productTourCompleted;
export const hasSeenQ2WalletV4TourSelector = (state: State) => state.settings.hasSeenQ2WalletV4Tour;
export const hasSeenQ3WalletV4TourSelector = (state: State) => state.settings.hasSeenQ3WalletV4Tour;
export const analyticsConsentInfoSelector = (state: State) => selectConsent(state);
export const hasClickedRecoverSelector = (state: State) => state.settings.hasClickedRecover;
