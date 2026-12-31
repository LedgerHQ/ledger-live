/* eslint-disable no-console */
import "crypto";
import { v4 as uuid } from "uuid";
import Config from "react-native-config";
import { AppState, Linking, Platform, type NativeEventSubscription } from "react-native";
import { createClient, SegmentClient, UserTraits } from "@segment/analytics-react-native";
import { appVersion as nativeAppVersion, buildVersion } from "LLM/utils/appVersion";
import { setOnReadOnlyModeExitedIdentify } from "~/middleware/readOnlyModeAnalyticsMiddleware";
import { getDeviceLanguageTag } from "@shared/device-locale";
import {
  getFocusedRouteNameFromRoute,
  ParamListBase,
  RouteProp,
  useRoute,
} from "@react-navigation/native";
import snakeCase from "lodash/snakeCase";
import { idsToLanguage } from "@ledgerhq/types-live";
import type { FeatureId, Features } from "@shared/feature-flags";
import {
  flush,
  publishAnalyticsEvent,
  setAnalytics,
  setEnabledFn,
  setExtraPropsFn,
  setMandatoryExtraPropsFn,
  track as sharedTrack,
} from "@shared/analytics";

import { runOnceWhen } from "@ledgerhq/live-common/utils/runOnceWhen";
import {
  getStablecoinYieldSetting,
  getBitcoinYieldSetting,
  getEthDepositScreenSetting,
} from "@ledgerhq/live-common/earn/stakePrograms/index";
import {
  getAccountsWithFunds,
  getBlockchainsWithFunds,
  getTokensWithFunds,
} from "@features/platform-account-analytics";
import { getEnv } from "@shared/env";
import { getAndroidArchitecture, getAndroidVersionCode } from "../logic/cleanBuildVersion";
import { userIdSelector, isDummyUserId } from "@domain/entity-client-identity";
import { selectContacts } from "@domain/entity-contact";
import { selectIsLedgerSyncActive } from "@domain/entity-key-ring";
import { buildContactsGlobalProperties } from "@features/platform-contacts";
import { getContentAbTestTracking } from "@features/platform-content-ab-tests";
import { getNewSettingsTrackingValue } from "@features/flow-settings";
import { getAppLockAttributes } from "./getAppLockAttributes";
import { getPayAttributes } from "./getPayAttributes";
import {
  analyticsEnabledSelector,
  trackingEnabledSelector,
  languageSelector,
  localeSelector,
  sensitiveAnalyticsSelector,
  onboardingHasDeviceSelector,
  notificationsSelector,
  knownDeviceModelIdsSelector,
  customImageTypeSelector,
  personalizedRecommendationsEnabledSelector,
  hasSeenAnalyticsOptInPromptSelector,
  mevProtectionSelector,
  readOnlyModeEnabledSelector,
  seenDevicesSelector,
  isRebornSelector,
  isOnboardingFlowSelector,
  isPostOnboardingFlowSelector,
  analyticsConsentInfoSelector,
} from "../reducers/settings";
import { bleDevicesSelector } from "../reducers/ble";
import { DeviceLike, State } from "../reducers/types";
import { satisfactionSelector } from "../reducers/ratings";
import { accountsSelector } from "../reducers/accounts";
import type { AppStore } from "../reducers";
import { NavigatorName } from "~/const";
import { AnonymousIpPlugin } from "./AnonymousIpPlugin";
import { UserIdPlugin } from "./UserIdPlugin";
import { BrazePlugin } from "./BrazePlugin";
import { Maybe } from "../types/helpers";
import { aggregateData, getUniqueModelIdList } from "../logic/modelIdList";
import { getMigrationUserProps } from "LLM/storage/utils/migrations/analytics";
import { LiveConfig } from "@ledgerhq/live-config/LiveConfig";
import { getVersionedRedirects } from "LLM/hooks/useStake/useVersionedStakePrograms";
import {
  getStartupTimeBase,
  resolveStartupEvents,
  STARTUP_EVENTS,
} from "LLM/utils/resolveStartupEvents";
import { getTotalStakeableAssets } from "@ledgerhq/live-common/domain/getTotalStakeableAssets";
import { getOnboardingCounterfeitWarningAttributes } from "@ledgerhq/live-common/analytics/featureFlagHelpers/onboardingCounterfeitWarning";
import { getRecoverV2Attribute } from "@ledgerhq/live-common/analytics/featureFlagHelpers/recoverV2";
import { getWallet40Attributes } from "@ledgerhq/live-common/analytics/featureFlagHelpers/wallet40";
import { getRemoteABTestingAttributes } from "@ledgerhq/live-common/analytics/remoteABTesting/remoteABTestingAnalytics";
import { getServicesEntryPointsAttributes } from "@features/flow-portfolio-services-entry-points";
import { getAgentIntentAttributes } from "@features/flow-agent-intent-entry-points";
import { getNewReceiveFlowAttributes } from "@features/flow-receive";
import { deviceOnboardingTraits } from "@features/platform-device-onboarding-analytics";
import { isAccountDetailAnalyticsBannerEnabled } from "@features/flow-account-detail";
import { AuthorizationStatus } from "@react-native-firebase/messaging";
import {
  getNotificationPermissionStatus,
  type NotificationPermissionStatus,
} from "~/logic/getNotificationPermissionStatus";
import { isDatadogEnabled } from "~/datadog";
import { DdLogs } from "@datadog/mobile-react-native";
import { shouldIncludeSegmentIdentity } from "./segmentIdentity";

const sessionId = uuid();
const appVersion = `${nativeAppVersion} (${buildVersion})`;
const { ANALYTICS_LOGS, ANALYTICS_TOKEN } = Config;

type MaybeAppStore = Maybe<AppStore>;

let storeInstance: MaybeAppStore; // is the redux store. it's also used as a flag to know if analytics is on or off.
let segmentClient: SegmentClient | undefined;
let analyticsFeatureFlagMethod: null | (<T extends FeatureId>(key: T) => Features[T] | null);

let cachedOsPermissionStatus: NotificationPermissionStatus | undefined;
let osPermissionRefreshPromise: Promise<NotificationPermissionStatus | undefined> | null = null;
let appStateSubscription: NativeEventSubscription | undefined;
let hasWarnedNoSegmentClient = false;

const warnOnceNoSegmentClient = (eventName: string, kind: "track" | "screen") => {
  if (!isDatadogEnabled) return;
  if (hasWarnedNoSegmentClient) return;
  hasWarnedNoSegmentClient = true;
  DdLogs.warn("analytics_event_skipped_no_client", { kind, eventName });
};

const refreshOsPermissionStatus = (): Promise<NotificationPermissionStatus | undefined> => {
  if (osPermissionRefreshPromise) return osPermissionRefreshPromise;
  osPermissionRefreshPromise = (async () => {
    try {
      cachedOsPermissionStatus = await getNotificationPermissionStatus();
    } catch {
      // keep last-known value on native failure
    } finally {
      osPermissionRefreshPromise = null;
    }
    return cachedOsPermissionStatus;
  })();
  return osPermissionRefreshPromise;
};

// Resolves with the cached value without a native call in steady state; while a refresh is
// in-flight (right after the app comes back to the foreground) it awaits that single refresh so
// events tracked in that window still get the up-to-date value instead of a stale one.
const getOsPermissionStatus = (): Promise<NotificationPermissionStatus | undefined> =>
  osPermissionRefreshPromise ?? Promise.resolve(cachedOsPermissionStatus);

export function setAnalyticsFeatureFlagMethod(method: typeof analyticsFeatureFlagMethod): void {
  analyticsFeatureFlagMethod = method;
}

const getFeatureFlagProperties = () => {
  if (!analyticsFeatureFlagMethod || !segmentClient) return {};
  (async () => {
    const fetchAdditionalCoins = analyticsFeatureFlagMethod("fetchAdditionalCoins");
    const stakingProviders = analyticsFeatureFlagMethod("ethStakingProviders");
    const rawStakePrograms = analyticsFeatureFlagMethod("stakePrograms");
    const ptxCard = analyticsFeatureFlagMethod("ptxCard");

    const ptxSwapLiveAppMobileFlag = analyticsFeatureFlagMethod("ptxSwapLiveAppMobile");
    const ptxSwapLiveAppKycWarning = analyticsFeatureFlagMethod("ptxSwapLiveAppKycWarning");
    const ptxBorrowLiveAppFlag = analyticsFeatureFlagMethod("ptxBorrowLiveApp");
    const stableSavingsFlag = analyticsFeatureFlagMethod("stableSavings");
    const ptxEarnCtaOnMobileFlag = analyticsFeatureFlagMethod("ptxEarnCtaOnMobile");
    const lwmAnalyticsConsentOnboardingFlag = analyticsFeatureFlagMethod(
      "lwmAnalyticsConsentOnboarding",
    );
    const lwmNotificationsOptInFlag = analyticsFeatureFlagMethod("lwmNotificationsOptIn");
    const lwmMyWalletDeviceListFlag = analyticsFeatureFlagMethod("lwmMyWalletDeviceList");

    const isBatch1Enabled =
      !!fetchAdditionalCoins?.enabled && fetchAdditionalCoins?.params?.batch === 1;
    const isBatch2Enabled =
      !!fetchAdditionalCoins?.enabled && fetchAdditionalCoins?.params?.batch === 2;
    const isBatch3Enabled =
      !!fetchAdditionalCoins?.enabled && fetchAdditionalCoins?.params?.batch === 3;
    const stakingProvidersEnabled =
      stakingProviders?.enabled && stakingProviders?.params?.listProvider.length;

    const ptxSwapLiveAppMobileEnabled = Boolean(ptxSwapLiveAppMobileFlag?.enabled);
    const ptxSwapLiveAppKycWarningEnabled = Boolean(ptxSwapLiveAppKycWarning?.enabled);
    const borrowFeature = Boolean(ptxBorrowLiveAppFlag?.enabled);
    const stableSavings = Boolean(stableSavingsFlag?.enabled);
    const ptxEarnCtaOnMobile = Boolean(ptxEarnCtaOnMobileFlag?.enabled);
    const lwmAnalyticsConsentOnboarding = Boolean(lwmAnalyticsConsentOnboardingFlag?.enabled);
    const lwmNotificationsOptIn = Boolean(lwmNotificationsOptInFlag?.enabled);
    const lwmMyWalletDeviceList = Boolean(lwmMyWalletDeviceListFlag?.enabled);

    // Apply versioned redirects logic to the stakePrograms feature flag
    const appVersion = LiveConfig.instance.appVersion || "0.0.0";
    const stakePrograms = rawStakePrograms
      ? getVersionedRedirects(rawStakePrograms, appVersion)
      : null;

    const stakingCurrenciesEnabled: string[] | string =
      stakePrograms?.enabled && stakePrograms?.params?.list?.length
        ? stakePrograms.params.list
        : "flag not loaded";
    const partnerStakingCurrenciesEnabled: string[] | string =
      stakePrograms?.enabled && stakePrograms?.params?.redirects
        ? Object.keys(stakePrograms.params.redirects)
        : "flag not loaded";

    const stablecoinYield = getStablecoinYieldSetting(stakePrograms);
    const bitcoinYield = getBitcoinYieldSetting(stakePrograms);
    const ethDepositScreen = getEthDepositScreenSetting(stakePrograms);

    updateIdentify({
      isBatch1Enabled,
      isBatch2Enabled,
      isBatch3Enabled,
      stakingProvidersEnabled,
      ptxCard: ptxCard?.enabled,
      stablecoinYield,
      bitcoinYield,
      ethDepositScreen,
      stakingCurrenciesEnabled,
      partnerStakingCurrenciesEnabled,
      ptxSwapLiveAppMobileEnabled,
      ptxSwapLiveAppKycWarningEnabled,
      borrowFeature,
      stableSavings,
      ptxEarnCtaOnMobile,
      lwmAnalyticsConsentOnboarding,
      lwmNotificationsOptIn,
      lwmMyWalletDeviceList,
    });
  })();
};

runOnceWhen(() => !!analyticsFeatureFlagMethod && !!segmentClient, getFeatureFlagProperties);

const getLedgerSyncAttributes = (state: State) => {
  if (!analyticsFeatureFlagMethod) return false;
  const ledgerSync = analyticsFeatureFlagMethod("llmWalletSync");
  const ledgerSyncOptimisation = analyticsFeatureFlagMethod("lwmLedgerSyncOptimisation");
  const ledgerSyncDie = analyticsFeatureFlagMethod("lwmLedgerSyncDie");

  return {
    hasLedgerSync: !!ledgerSync?.enabled,
    ledgerSyncActivated: selectIsLedgerSyncActive(state),
    ledger_sync_revamp: !!ledgerSyncOptimisation?.enabled,
    ledger_sync_die: !!ledgerSyncDie?.enabled,
  };
};

const getRebornAttributes = () => {
  return {
    llmRebornLP_A: true,
    llmRebornLP_B: false,
  };
};

const getMEVAttributes = (state: State) => {
  if (!analyticsFeatureFlagMethod) return false;

  const hasMEVActivated = mevProtectionSelector(state);

  return {
    MEVProtectionActivated: hasMEVActivated ? "Yes" : "No",
  };
};

const getMandatoryProperties = (store: AppStore) => {
  const state: State = store.getState();
  const userId = userIdSelector(state);
  const includeIdentity = shouldIncludeSegmentIdentity(state);
  const userIdStr =
    includeIdentity && !isDummyUserId(userId) ? userId.exportUserIdForAnalytics() : undefined;
  const analyticsEnabled = analyticsEnabledSelector(state);
  const personalizedRecommendationsEnabled = personalizedRecommendationsEnabledSelector(state);
  const hasSeenAnalyticsOptInPrompt = hasSeenAnalyticsOptInPromptSelector(state);
  const readOnlyMode = readOnlyModeEnabledSelector(state);
  const devModeEnabled = getEnv("MANAGER_DEV_MODE");
  const analyticsInfo = analyticsConsentInfoSelector(state);
  const analyticsConsentOnboardingAttributes = getAnalyticsConsentOnboardingAttributes();
  const notificationsOptInAttributes = getNotificationsOptInAttributes();
  const language = languageSelector(state);
  const abTests = getContentAbTestTracking(language);
  const newSettings = getNewSettingsTrackingValue(analyticsFeatureFlagMethod?.("newSettings"));
  const addAccountDeviceIntent =
    analyticsFeatureFlagMethod?.("addAccountDeviceIntent")?.enabled ?? false;
  return {
    ...(userIdStr ? { userId: userIdStr, braze_external_id: userIdStr } : {}),
    devModeEnabled,
    optInAnalytics: analyticsEnabled,
    optInPersonalRecommendations: personalizedRecommendationsEnabled,
    hasSeenAnalyticsOptInPrompt,
    readOnlyMode,
    analyticsInfo,
    ab_tests: abTests,
    newSettings,
    addAccountDeviceIntent,
    ...analyticsConsentOnboardingAttributes,
    ...notificationsOptInAttributes,
  };
};

const getMADAttributes = () => {
  if (!analyticsFeatureFlagMethod) return false;
  const madFeatureFlag = analyticsFeatureFlagMethod("llmModularDrawer");
  const rollout_phase = "INC2";

  const isEnabled = madFeatureFlag?.enabled ?? false;

  return {
    rollout_phase,
    isEnabled,
    add_account: madFeatureFlag?.params?.add_account ?? false,
    live_app: madFeatureFlag?.params?.live_app ?? false,
    receive_flow: madFeatureFlag?.params?.receive_flow ?? false,
    send_flow: madFeatureFlag?.params?.send_flow ?? false,
    isModularizationEnabled: madFeatureFlag?.params?.enableModularization ?? false,
  };
};

const getAnalyticsConsentOnboardingAttributes = () => {
  if (!analyticsFeatureFlagMethod) return { lwmAnalyticsConsentOnboarding: false };
  const flag = analyticsFeatureFlagMethod("lwmAnalyticsConsentOnboarding");
  return {
    lwmAnalyticsConsentOnboarding: !!flag?.enabled,
  };
};

const getNotificationsOptInAttributes = () => {
  if (!analyticsFeatureFlagMethod) return { lwmNotificationsOptIn: false };
  const flag = analyticsFeatureFlagMethod("lwmNotificationsOptIn");
  return {
    lwmNotificationsOptIn: !!flag?.enabled,
  };
};

const getBackupHubAttributes = () => {
  if (!analyticsFeatureFlagMethod) return { lwmBackupHub: false };
  const flag = analyticsFeatureFlagMethod("lwmBackupHub");
  return {
    lwmBackupHub: !!flag?.enabled,
  };
};

const getProductTourAttributes = () => {
  if (!analyticsFeatureFlagMethod) return { lwmProductTour: false };
  const flag = analyticsFeatureFlagMethod("lwmProductTour");
  return {
    lwmProductTour: !!flag?.enabled,
  };
};

const getLazyOnboardingBannerAttributes = () => {
  if (!analyticsFeatureFlagMethod) {
    return { lazyOnboardingBanner: false, lazyOnboardingBannerMode: null };
  }
  const flag = analyticsFeatureFlagMethod("lazyOnboardingBanner");
  const enabled = !!flag?.enabled;
  return {
    lazyOnboardingBanner: enabled,
    // Only expose mode for the enabled cohort — defaults still exist when the flag is off.
    lazyOnboardingBannerMode: enabled ? (flag?.params?.mode ?? null) : null,
  };
};

const getLdmkAndSyncFlags = () => ({
  ldmkCosmosSigner: analyticsFeatureFlagMethod?.("ldmkCosmosSigner") ?? {
    enabled: false,
  },
  ldmkPolkadotSigner: analyticsFeatureFlagMethod?.("ldmkPolkadotSigner") ?? {
    enabled: false,
  },
  ldmkTronSigner: analyticsFeatureFlagMethod?.("ldmkTronSigner") ?? {
    enabled: false,
  },
});

const getStakingCurrenciesFromFlags = () => {
  const stakePrograms = analyticsFeatureFlagMethod?.("stakePrograms");
  const stakingCurrenciesEnabled =
    stakePrograms?.enabled && stakePrograms?.params?.list?.length ? stakePrograms.params.list : [];
  const partnerStakingCurrenciesEnabled =
    stakePrograms?.enabled && stakePrograms?.params?.redirects
      ? Object.keys(stakePrograms.params.redirects)
      : [];
  return {
    stakePrograms,
    stakingCurrenciesEnabled,
    partnerStakingCurrenciesEnabled,
  };
};

const getFlowAndSatisfactionProps = (
  state: State,
  satisfaction: ReturnType<typeof satisfactionSelector>,
) => ({
  ...(isOnboardingFlowSelector(state) ? { flow: "onboarding" as const } : {}),
  ...(isPostOnboardingFlowSelector(state) ? { flow: "post-onboarding" as const } : {}),
  ...(satisfaction ? { satisfaction } : {}),
});

const extraProperties = async (store: AppStore) => {
  const state: State = store.getState();
  const madAttributes = getMADAttributes();
  const mandatoryProperties = getMandatoryProperties(store);
  const sensitiveAnalytics = sensitiveAnalyticsSelector(state);
  const systemLanguage = sensitiveAnalytics ? null : getDeviceLanguageTag();
  const knownDeviceModelIds = knownDeviceModelIdsSelector(state);
  const customImageType = customImageTypeSelector(state);
  const language = sensitiveAnalytics ? null : languageSelector(state);
  const region = sensitiveAnalytics ? null : localeSelector(state);
  const devices = seenDevicesSelector(state);
  const bleDevices = bleDevicesSelector(state);
  const satisfaction = satisfactionSelector(state);
  const accounts = accountsSelector(state);
  const contactsAttributes = buildContactsGlobalProperties({
    contacts: selectContacts(state),
  });
  const contactsFeature = analyticsFeatureFlagMethod?.("lwmContacts") ?? { enabled: false };
  const lastDevice = devices.at(-1) || bleDevices.at(-1);
  const { ldmkCosmosSigner, ldmkPolkadotSigner, ldmkTronSigner } = getLdmkAndSyncFlags();
  const deviceInfo = lastDevice
    ? {
        deviceVersion: lastDevice.deviceInfo?.version,
        deviceLanguage:
          lastDevice.deviceInfo?.languageId === undefined
            ? undefined
            : idsToLanguage[lastDevice.deviceInfo.languageId],
        appLength: (lastDevice as DeviceLike)?.appsInstalled,
        modelId: lastDevice.modelId,
      }
    : {};

  const onboardingHasDevice = onboardingHasDeviceSelector(state);
  const isReborn = isRebornSelector(state);

  const notifications = notificationsSelector(state);
  const osPermissionStatus = await getOsPermissionStatus();
  const hasEnabledOsNotifications = osPermissionStatus === AuthorizationStatus.AUTHORIZED;

  const notificationsOptedIn = {
    notificationsAllowed: notifications.areNotificationsAllowed,
    optInAnnouncements: notifications.announcementsCategory,
    optInLargeMovers: notifications.largeMoverCategory,
    optInTxAlerts: notifications.transactionsAlertsCategory,
    optInTotalMarketCap: notifications.totalMarketCap,
    optInTopGainersLosers: notifications.topGainersLosers,
    hasEnabledOsNotifications,
  };
  const notificationsBlacklisted = Object.entries(notifications)
    .filter(([key, value]) => key !== "areNotificationsAllowed" && value === false)
    .map(([key]) => key);

  const accountsWithFunds = getAccountsWithFunds(accounts);
  const blockchainWithFunds = getBlockchainsWithFunds(accounts);
  const tokenWithFunds = getTokensWithFunds(accounts);

  const stakingProviders = analyticsFeatureFlagMethod?.("ethStakingProviders");
  const stakingProvidersCount =
    stakingProviders?.enabled && stakingProviders?.params?.listProvider.length;

  const { stakePrograms, stakingCurrenciesEnabled, partnerStakingCurrenciesEnabled } =
    getStakingCurrenciesFromFlags();

  // Currency or token ids from all stakeable accounts & subAccounts with positive balance
  const { combinedIds, stakeableAssets } = getTotalStakeableAssets(
    accounts,
    stakingCurrenciesEnabled,
    partnerStakingCurrenciesEnabled,
  );

  const stakeableAssetsList = stakeableAssets.map(
    asset => `${asset.ticker} on ${asset.networkName}`,
  );

  const stablecoinYield = getStablecoinYieldSetting(stakePrograms ?? null);
  const bitcoinYield = getBitcoinYieldSetting(stakePrograms ?? null);
  const ethDepositScreen = getEthDepositScreenSetting(stakePrograms ?? null);
  const ledgerSyncAtributes = getLedgerSyncAttributes(state);
  const rebornAttributes = getRebornAttributes();
  const mevProtectionAttributes = getMEVAttributes(state);
  const migrationToMMKV = getMigrationUserProps();
  const wallet40Attributes = getWallet40Attributes(analyticsFeatureFlagMethod, "lwm");
  const onboardingWidgetFlag = analyticsFeatureFlagMethod?.("onboardingWidget");
  const onboardingCounterfeitWarningAttributes = getOnboardingCounterfeitWarningAttributes(
    analyticsFeatureFlagMethod,
    "lwm",
  );
  const remoteABTestingAttributes = getRemoteABTestingAttributes(analyticsFeatureFlagMethod);
  // NOTE: Currently there no reliable way to uniquely identify devices from DeviceModelInfo.
  // So device counts is approximated as follows:
  // Each model of device seen which was not connected in Bluetooth is counted as a 1 device.
  const seenBleModels = new Set(bleDevices.map(d => d.modelId));
  const usbDeviceModelSeen = devices.filter(d => !seenBleModels.has(d.modelId));
  const devicesCount = bleDevices.length + usbDeviceModelSeen.length;
  const modelIdQtyList = {
    ...aggregateData(bleDevices),
    ...aggregateData(usbDeviceModelSeen),
  };

  const startupEvents = resolveStartupEvents();
  const legacyStartupTime = startupEvents.find(
    ({ event }) => event === STARTUP_EVENTS.APP_STARTED,
  )?.time;

  const backupHubAttributes = getBackupHubAttributes();
  const productTourAttributes = getProductTourAttributes();
  const lazyOnboardingBannerAttributes = getLazyOnboardingBannerAttributes();
  const payAttributes = getPayAttributes(
    state,
    analyticsFeatureFlagMethod?.("lwmPayTab")?.enabled ?? false,
    accounts ?? [],
  );
  const appLockAttributes = getAppLockAttributes(
    state,
    analyticsFeatureFlagMethod?.("lwmPasswordRevamp")?.enabled ?? false,
  );
  const entryPointsServices = getServicesEntryPointsAttributes(
    analyticsFeatureFlagMethod?.("entryPointsServices"),
  );
  const agentIntent = getAgentIntentAttributes(analyticsFeatureFlagMethod?.("agentIntent"));
  const newReceive = getNewReceiveFlowAttributes(analyticsFeatureFlagMethod?.("newReceiveFlow"));
  const accountDetailFeature = analyticsFeatureFlagMethod?.("accountDetail");
  const accountDetail = accountDetailFeature?.enabled ?? false;
  const accountDetailAnalyticsBanner = isAccountDetailAnalyticsBannerEnabled(accountDetailFeature);
  const recoverV2 = getRecoverV2Attribute(analyticsFeatureFlagMethod);

  return {
    ...mandatoryProperties,
    appVersion,
    androidVersionCode: getAndroidVersionCode(buildVersion),
    androidArchitecture: getAndroidArchitecture(buildVersion),
    environment: ANALYTICS_LOGS ? "development" : "production",
    platform: "mobile",
    systemLanguage: sensitiveAnalytics ? null : systemLanguage,
    language,
    appLanguage: language, // In Braze it can't be called language
    region: region?.split("-")[1] || region,
    platformOS: Platform.OS,
    platformVersion: Platform.Version,
    sessionId,
    devicesCount,
    modelIdQtyList,
    modelIdList: getUniqueModelIdList(devices),
    isReborn,
    onboardingHasDevice,
    ...getFlowAndSatisfactionProps(state, satisfaction),
    ...deviceInfo,
    notificationsBlacklisted,
    ...notificationsOptedIn,
    accountsWithFunds,
    blockchainWithFunds,
    ContactsAttributes: contactsFeature,
    ...contactsAttributes,
    appTimeToInteractiveMilliseconds: legacyStartupTime, // WARNING: this is not accurate in practice the splash is still blocking the user at this point
    appTimeToInteractiveBase: legacyStartupTime === undefined ? undefined : getStartupTimeBase(),
    staxDeviceUser: knownDeviceModelIds.stax,
    staxLockscreen: customImageType || "none",
    stakingProvidersEnabled: stakingProvidersCount || "flag not loaded",
    stablecoinYield,
    bitcoinYield,
    ethDepositScreen,
    ...ledgerSyncAtributes,
    ...rebornAttributes,
    ...mevProtectionAttributes,
    ...backupHubAttributes,
    ...productTourAttributes,
    ...lazyOnboardingBannerAttributes,
    migrationToMMKV,
    tokenWithFunds,
    isLDMKCosmosSignerEnabled: ldmkCosmosSigner?.enabled,
    isLDMKPolkadotSignerEnabled: ldmkPolkadotSigner?.enabled,
    isLDMKTronSignerEnabled: ldmkTronSigner?.enabled,
    stakingCurrenciesEnabled,
    partnerStakingCurrenciesEnabled,
    madAttributes,
    totalStakeableAssets: combinedIds.size,
    stakeableAssets: stakeableAssetsList,
    wallet40Attributes,
    ...payAttributes,
    ...appLockAttributes,
    finishOnboardingWidget: onboardingWidgetFlag?.enabled,
    ...onboardingCounterfeitWarningAttributes,
    entryPointsServices,
    assetNewsFf: { enabled: analyticsFeatureFlagMethod?.("assetNews")?.enabled ?? false },
    avatarFf: { enabled: analyticsFeatureFlagMethod?.("avatar")?.enabled ?? false },
    agentIntent,
    newReceive,
    accountDetail,
    accountDetailAnalyticsBanner,
    recoverV2,
    ...remoteABTestingAttributes,
    ...deviceOnboardingTraits(analyticsFeatureFlagMethod?.("deviceOnboarding")),
    deviceOnboardingOsUpdate:
      analyticsFeatureFlagMethod?.("deviceOnboardingOsUpdate")?.enabled ?? false,
  };
};

const token = ANALYTICS_TOKEN;

setAnalytics({
  track: async (event, props) => {
    if (!token) return "skipped_no_token";
    if (!segmentClient) {
      warnOnceNoSegmentClient(event, event.startsWith("Page ") ? "screen" : "track");
      return "skipped_no_client";
    }
    await segmentClient.track(event, props as Parameters<SegmentClient["track"]>[1]);
  },
  log: (type, event, props) => {
    if (!ANALYTICS_LOGS) return;
    if (type === "page") {
      console.log("analytics:screen", event, props);
    } else {
      console.log("analytics:track", event, props);
    }
  },
  flush: async () => {
    await segmentClient?.flush();
  },
});

export const start = async (store: AppStore): Promise<SegmentClient | undefined> => {
  storeInstance = store;

  setEnabledFn(() => trackingEnabledSelector(store.getState()));
  setExtraPropsFn(() => extraProperties(store));
  setMandatoryExtraPropsFn(() => getMandatoryProperties(store));
  setOnReadOnlyModeExitedIdentify(updateIdentify);

  // Prime the OS notification permission cache and keep it fresh on every foreground, so that
  // `hasEnabledOsNotifications` reflects changes the user made in the phone settings.
  refreshOsPermissionStatus();
  appStateSubscription?.remove();
  appStateSubscription = AppState.addEventListener("change", nextAppState => {
    if (nextAppState === "active") {
      refreshOsPermissionStatus();
    } else if (nextAppState === "background" || nextAppState === "inactive") {
      void flush().catch(error => {
        if (ANALYTICS_LOGS) console.warn("Failed to flush analytics in background:", error);
      });
    }
  });

  // Created before any await so events tracked during startup are queued by the SDK
  // instead of dropped for lack of a client.
  if (token) {
    segmentClient = createClient({
      writeKey: token,
      debug: !!ANALYTICS_LOGS,
    });
    // This allows us to not retrieve users ip addresses for privacy reasons
    segmentClient.add({ plugin: new AnonymousIpPlugin() });
    // This allows us to make sure we are adding the userId to the event
    segmentClient.add({ plugin: new UserIdPlugin(store) });
    // This allows us to debounce identify events for Braze and save data points
    segmentClient.add({ plugin: new BrazePlugin() });

    wrapSegmentClientFlush(segmentClient);

    await updateIdentify();
  }

  console.log("START ANALYTICS", ANALYTICS_LOGS);
  const initialUrl = await Linking.getInitialURL();
  const isDeeplinkSession = !!initialUrl;

  if (ANALYTICS_LOGS) {
    const state = store.getState();
    const userId = userIdSelector(state);
    if (!isDummyUserId(userId)) {
      console.log("analytics:identify", userId.exportUserIdForAnalytics());
    }
  }

  await sharedTrack("Start", { isDeeplinkSession });

  return segmentClient;
};

export const updateIdentify = async (additionalProperties?: UserTraits, mandatory?: boolean) => {
  if (!storeInstance) {
    return;
  }

  const state = storeInstance.getState();
  const isTracking = getIsTracking(state, mandatory);
  if (!isTracking.enabled) {
    return;
  }

  const userExtraProperties = await extraProperties(storeInstance);
  const mandatoryProperties = getMandatoryProperties(storeInstance);
  const baseProperties = mandatory ? mandatoryProperties : userExtraProperties;
  const allProperties = additionalProperties
    ? { ...baseProperties, ...additionalProperties }
    : baseProperties;
  if (ANALYTICS_LOGS) console.log("analytics:identify", allProperties);
  if (!token) return;
  if (!segmentClient) return;
  const segmentUserId = shouldIncludeSegmentIdentity(state)
    ? userExtraProperties.userId
    : undefined;
  const overlayProperties = { userIdPresent: Boolean(segmentUserId) };
  try {
    await segmentClient.identify(segmentUserId, allProperties);
    publishAnalyticsEvent({
      eventName: "[Identify]",
      eventProperties: overlayProperties,
      deliveryStatus: "enqueued",
    });
  } catch {
    publishAnalyticsEvent({
      eventName: "[Identify]",
      eventProperties: overlayProperties,
      deliveryStatus: "failed_tracking",
    });
  }
};

const wrapSegmentClientFlush = (client: SegmentClient) => {
  const originalFlush = client.flush.bind(client);
  client.flush = async () => {
    const pendingEvents = await client.pendingEvents().catch(() => 0);
    await originalFlush();
    if (pendingEvents === 0) return;

    publishAnalyticsEvent({
      eventName: "[Flush]",
      eventProperties: { pendingEvents },
      deliveryStatus: "flushed",
    });
  };
};

type EventType = (string & {}) | "button_clicked" | "error_message";

export function getIsTracking(
  state: State | null | undefined,
  mandatory?: boolean | null | undefined,
): { enabled: true } | { enabled: false; reason?: string } {
  if (!state) return { enabled: false, reason: "store not initialised" };
  const trackingEnabled = trackingEnabledSelector(state);

  if (!mandatory && !trackingEnabled) {
    return {
      enabled: false,
      reason: "analytics not enabled",
    };
  }
  return { enabled: true };
}

export const getPageNameFromRoute = (route: RouteProp<ParamListBase>) => {
  const routeName = getFocusedRouteNameFromRoute(route) || NavigatorName.Portfolio;
  return snakeCase(routeName);
};
export const trackWithRoute = (
  event: EventType,
  route: RouteProp<ParamListBase>,
  properties?: Record<string, unknown> | null,
  mandatory?: boolean | null,
) => {
  const page = getPageNameFromRoute(route);
  const newProperties = properties ? { page, ...properties } : { page };
  sharedTrack(event, newProperties, { mandatory: !!mandatory });
};

export const usePageNameFromRoute = () => {
  const route = useRoute();
  return getPageNameFromRoute(route);
};
