import { useCallback } from "react";
import type { ReadOnlyModeExitSource } from "@features/platform-device-onboarding-analytics";
import type { SourceFlow } from "@ledgerhq/live-dmk-shared";
import { setCounterValue as setCounterValueAction } from "@features/platform-settings-currency";
import {
  setLanguage as setLanguageAction,
  setLocale as setLocaleAction,
} from "@features/platform-settings-language";
import { savedThemeToTheme, setTheme as setThemeAction } from "@features/platform-settings-theme";
import {
  setFilterTokenOperationsZeroAmount,
  setHideEmptyTokenAccounts,
  setHideSmallValueTokenOperations,
} from "@domain/entity-settings-asset-management";
import { useDispatch, useSelector } from "LLD/hooks/redux";
import type { AppDispatch } from "~/state-manager/configureStore";
import { useTranslation } from "react-i18next";
import { DeviceModelId } from "@ledgerhq/devices";
import { PortfolioRange, DeviceModelInfo, DeviceInfo } from "@ledgerhq/types-live";
import { setEnvOnAllThreads } from "~/helpers/env";
import {
  SettingsState as Settings,
  hideEmptyTokenAccountsSelector,
  hideSmallValueTokenOperationsSelector,
  filterTokenOperationsZeroAmountSelector,
  selectedTimeRangeSelector,
  SettingsState,
} from "~/renderer/reducers/settings";
import { useRefreshAccountsOrdering } from "~/renderer/actions/general";
import { Language, Locale } from "~/config/languages";
import {
  PURGE_EXPIRED_ANONYMOUS_USER_NOTIFICATIONS,
  SET_HAS_DISMISSED_CONTACTS_FEATURE_INTRODUCTION,
  SET_PRODUCT_TOUR_COMPLETED,
  TOGGLE_MEMOTAG_INFO,
  UPDATE_ANONYMOUS_USER_NOTIFICATIONS,
} from "./constants";
export type SaveSettings = (a: Partial<Settings>) => {
  type: string;
  payload: Partial<Settings>;
};
export const saveSettings: SaveSettings = payload => ({
  type: "SAVE_SETTINGS",
  payload,
});

export const setCountervalueFirst = (countervalueFirst: boolean) =>
  saveSettings({
    countervalueFirst,
  });
export const setSelectedTimeRange = (selectedTimeRange: PortfolioRange) =>
  saveSettings({
    selectedTimeRange,
  });
export const setDeveloperMode = (developerMode: boolean) =>
  saveSettings({
    developerMode,
  });
export {
  saveConsent as setAnalyticsConsentInfo,
  setAnalytics as setShareAnalytics,
  setBugReports as setCrashReporting,
  setPersonalizedRecommendations as setSharePersonalizedRecommendations,
} from "@features/platform-settings-privacy";

export const setHasInstalledApps = (hasInstalledApps: boolean) =>
  saveSettings({
    hasInstalledApps,
  });

// developer
export const setAllowDebugApps = (allowDebugApps: boolean) =>
  saveSettings({
    allowDebugApps,
  });

export const setHideNightlyLayer = (hideNightlyLayer: boolean) =>
  saveSettings({
    hideNightlyLayer,
  });

export const setAllowExperimentalApps = (allowExperimentalApps: boolean) =>
  saveSettings({
    allowExperimentalApps,
  });

export const setEnablePlatformDevTools = (enablePlatformDevTools: boolean) =>
  saveSettings({
    enablePlatformDevTools,
  });
export const setCounterValue = (counterValue: string) => setCounterValueAction(counterValue);
export const setLanguage = (language?: Language | null) => setLanguageAction(language ?? null);
export const setTheme = (theme?: string | null) =>
  setThemeAction(savedThemeToTheme(theme, "desktop") ?? "system");
export const setLocale = (locale: Locale) => setLocaleAction(locale);
export const setUSBTroubleshootingIndex = (USBTroubleshootingIndex?: number) =>
  saveSettings({
    USBTroubleshootingIndex,
  });
export function useHideEmptyTokenAccounts(): [boolean, (hideEmptyTokenAccounts: boolean) => void] {
  const dispatch = useDispatch();
  const value = useSelector(hideEmptyTokenAccountsSelector);
  const refreshAccountsOrdering = useRefreshAccountsOrdering();
  const setter = useCallback(
    (hideEmptyTokenAccounts: boolean) => {
      if (setEnvOnAllThreads("HIDE_EMPTY_TOKEN_ACCOUNTS", hideEmptyTokenAccounts)) {
        dispatch(setHideEmptyTokenAccounts(hideEmptyTokenAccounts));
        refreshAccountsOrdering();
      }
    },
    [dispatch, refreshAccountsOrdering],
  );
  return [value, setter];
}
export function useFilterTokenOperationsZeroAmount(): [
  boolean,
  (filterTokenOperationsZeroAmount: boolean) => void,
] {
  const dispatch = useDispatch();
  const value = useSelector(filterTokenOperationsZeroAmountSelector);
  const setter = useCallback(
    (filterTokenOperationsZeroAmount: boolean) => {
      if (setEnvOnAllThreads("FILTER_ZERO_AMOUNT_ERC20_EVENTS", filterTokenOperationsZeroAmount)) {
        dispatch(setFilterTokenOperationsZeroAmount(filterTokenOperationsZeroAmount));
      }
    },
    [dispatch],
  );
  return [value, setter];
}
export function useHideSmallValueTokenOperations(): [
  boolean,
  (hideSmallValueTokenOperations: boolean) => void,
] {
  const dispatch = useDispatch();
  const value = useSelector(hideSmallValueTokenOperationsSelector);
  const setter = useCallback(
    (hideSmallValueTokenOperations: boolean) => {
      dispatch(setHideSmallValueTokenOperations(hideSmallValueTokenOperations));
    },
    [dispatch],
  );
  return [value, setter];
}
export type PortfolioRangeOption = {
  key: PortfolioRange;
  value: string;
  label: string;
};
export function useTimeRange(): [
  PortfolioRange,
  (range: PortfolioRangeOption | PortfolioRange) => void,
  PortfolioRangeOption[],
] {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const val = useSelector(selectedTimeRangeSelector);
  const setter = useCallback(
    (_range: PortfolioRange | PortfolioRangeOption) => {
      const range = typeof _range === "string" ? _range : _range.key;
      dispatch(setSelectedTimeRange(range));
    },
    [dispatch],
  );
  const ranges: PortfolioRange[] = ["day", "week", "month", "year", "all"];
  const options: PortfolioRangeOption[] = ranges.map(key => ({
    key,
    value: t(`time.range.${key}`),
    label: t(`time.range.${key}`),
  }));
  return [val, setter, options];
}

export const setShowClearCacheBanner = (showClearCacheBanner: boolean) =>
  saveSettings({
    showClearCacheBanner,
  });
export const setSidebarCollapsed = (sidebarCollapsed: boolean) =>
  saveSettings({
    sidebarCollapsed,
  });

export const deprecateWarningReminder = (coinName: string) => ({
  type: "DEPRECATION_DO_NOT_REMIND",
  payload: coinName,
});

export const setLastSeenCustomImage = (lastSeenCustomImage: {
  imageSize: number;
  imageHash: string;
}) => ({
  type: "SET_LAST_SEEN_CUSTOM_IMAGE",
  payload: {
    imageSize: lastSeenCustomImage.imageSize,
    imageHash: lastSeenCustomImage.imageHash,
  },
});
export const clearLastSeenCustomImage = () => ({
  type: "SET_LAST_SEEN_CUSTOM_IMAGE",
  payload: {
    imageSize: 0,
    imageHash: "",
  },
});

type FetchSettings = (a: SettingsState) => (a: AppDispatch) => void;
export const fetchSettings: FetchSettings = (settings: SettingsState) => dispatch => {
  dispatch({
    type: "FETCH_SETTINGS",
    payload: settings,
  });
};

export const dismissBanner = (bannerKey: string) => ({
  type: "SETTINGS_DISMISS_BANNER",
  payload: bannerKey,
});
export const setPreferredDeviceModel = (preferredDeviceModel: DeviceModelId) =>
  saveSettings({
    preferredDeviceModel,
  });
export const setLastSeenDeviceInfo = ({
  lastSeenDevice,
  latestFirmware,
  source,
  sourceFlow,
}: {
  lastSeenDevice: DeviceModelInfo;
  latestFirmware: unknown;
  source?: ReadOnlyModeExitSource;
  sourceFlow?: SourceFlow;
}) => {
  const meta =
    source !== undefined || sourceFlow !== undefined
      ? {
          ...(source !== undefined ? { readOnlyExitSource: source } : {}),
          ...(sourceFlow !== undefined ? { readOnlyExitSourceFlow: sourceFlow } : {}),
        }
      : undefined;

  return {
    type: "LAST_SEEN_DEVICE_INFO",
    payload: {
      lastSeenDevice,
      latestFirmware,
    },
    ...(meta ? { meta } : {}),
  };
};
export const setLastSeenDevice = ({ deviceInfo }: { deviceInfo: DeviceInfo }) => ({
  type: "LAST_SEEN_DEVICE",
  payload: {
    deviceInfo,
  },
});

export const addNewDeviceModel = ({ deviceModelId }: { deviceModelId: DeviceModelId }) => ({
  type: "ADD_NEW_DEVICE_MODEL",
  payload: deviceModelId,
});
export const setDeepLinkUrl = (url?: string | null) => ({
  type: "SET_DEEPLINK_URL",
  payload: url,
});
export const setHasSeenAnalyticsOptInPrompt = (hasSeenAnalyticsOptInPrompt: boolean) => ({
  type: "SET_HAS_SEEN_ANALYTICS_OPT_IN_PROMPT",
  payload: hasSeenAnalyticsOptInPrompt,
});

export const setDismissedContentCards = (payload: { id: string; timestamp: number }) => ({
  type: "SET_DISMISSED_CONTENT_CARDS",
  payload,
});

export const removeDismissedContentCards = (payload: { ids: string[] }) => ({
  type: "REMOVE_DISMISSED_CONTENT_CARDS",
  payload,
});

export const clearDismissedContentCards = (payload: { now: Date }) => ({
  type: "CLEAR_DISMISSED_CONTENT_CARDS",
  payload,
});

export const addStarredMarketCoins = (payload: string) => ({
  type: "MARKET_ADD_STARRED_COINS",
  payload,
});

export const removeStarredMarketCoins = (payload: string) => ({
  type: "MARKET_REMOVE_STARRED_COINS",
  payload,
});

export const setHasBeenUpsoldRecover = (payload: boolean) => ({
  type: "SET_HAS_BEEN_UPSOLD_RECOVER",
  payload,
});

export const setOnboardingUseCase = (payload: Settings["onboardingUseCase"]) => ({
  type: "SET_ONBOARDING_USE_CASE",
  payload,
});

export const setHasRedirectedToPostOnboarding = (payload: boolean) => ({
  type: "SET_HAS_REDIRECTED_TO_POST_ONBOARDING",
  payload,
});

export const setLastOnboardedDevice = (
  payload: Device | null,
  source?: ReadOnlyModeExitSource,
) => ({
  type: "SET_LAST_ONBOARDED_DEVICE",
  payload,
  ...(source ? { meta: { readOnlyExitSource: source } } : {}),
});

export const toggleShouldDisplayMemoTagInfo = (payload: boolean) => {
  return {
    type: TOGGLE_MEMOTAG_INFO,
    payload,
  };
};

export const purgeExpiredAnonymousUserNotifications = (payload: { now: Date }) => {
  return {
    type: PURGE_EXPIRED_ANONYMOUS_USER_NOTIFICATIONS,
    payload,
  };
};

export const updateAnonymousUserNotifications = (payload: {
  notifications: SettingsState["anonymousUserNotifications"];
}) => {
  return {
    type: UPDATE_ANONYMOUS_USER_NOTIFICATIONS,
    payload,
  };
};

export const setHasSeenQ2Tour = (hasSeenQ2Tour: boolean) => ({
  type: "SET_HAS_SEEN_Q2_TOUR",
  payload: hasSeenQ2Tour,
});

export const setHasSeenQ3Tour = (hasSeenQ3Tour: boolean) => ({
  type: "SET_HAS_SEEN_Q3_TOUR",
  payload: hasSeenQ3Tour,
});

export const setProductTourCompleted = (productTourCompleted: boolean) => ({
  type: SET_PRODUCT_TOUR_COMPLETED,
  payload: productTourCompleted,
});

export const setHasDismissedContactsFeatureIntroduction = (
  hasDismissedContactsFeatureIntroduction: boolean,
) => ({
  type: SET_HAS_DISMISSED_CONTACTS_FEATURE_INTRODUCTION,
  payload: hasDismissedContactsFeatureIntroduction,
});

export const setHasClickedRecover = (hasClickedRecover: boolean) => ({
  type: "SET_HAS_CLICKED_RECOVER",
  payload: hasClickedRecover,
});

export {
  setAutoLockTimeout,
  setHideBalance as setDiscreetMode,
  setMevProtection,
} from "@domain/entity-settings-security";
export {
  blacklistToken,
  setCurrencySettings,
  showToken,
} from "@domain/entity-settings-asset-management";
