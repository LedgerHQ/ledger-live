import { AnalyticsBrowser } from "@segment/analytics-next";
import {
  getAccountsWithFunds,
  getBlockchainsWithFunds,
  getTokensWithFunds,
} from "@features/platform-account-analytics";
import {
  getStablecoinYieldSetting,
  getBitcoinYieldSetting,
  getEthDepositScreenSetting,
} from "@ledgerhq/live-common/earn/stakePrograms/index";
import { runOnceWhen } from "@ledgerhq/live-common/utils/runOnceWhen";
import { getUserTrackingAttributes } from "@ledgerhq/live-common/bridge/descriptor/registry";
import { LiveConfig } from "@ledgerhq/live-config/LiveConfig";
import { getEnv } from "@shared/env";
import {
  publishAnalyticsEvent,
  setAnalytics,
  setEnabledFn,
  setExtraPropsFn,
  setMandatoryExtraPropsFn,
  setPropsFilter,
} from "@shared/analytics";
import type { EventType } from "@shared/analytics";
import { getDefaultAccountName } from "@domain/entity-account-name";
import { selectContacts } from "@domain/entity-contact";
import { buildContactsGlobalProperties } from "@features/platform-contacts";
import { getPayAttributes } from "./getPayAttributes";
import { getServicesEntryPointsAttributes } from "@features/flow-portfolio-services-entry-points";
import { getAgentIntentAttributes } from "@features/flow-agent-intent-entry-points";
import { getNewReceiveFlowAttributes } from "@features/flow-receive";
import { isAccountDetailAnalyticsBannerEnabled } from "@features/flow-account-detail";
import { deviceOnboardingTraits } from "@features/platform-device-onboarding-analytics";
import type { AccountLike } from "@ledgerhq/types-live";
import { idsToLanguage } from "@ledgerhq/types-live";
import type { Feature, FeatureId, Features } from "@shared/feature-flags";
import invariant from "invariant";
import type * as Redux from "redux";
import { v4 as uuid } from "uuid";
import { userIdSelector } from "@domain/entity-client-identity";
import { selectIsLedgerSyncActive } from "@domain/entity-key-ring";
import { getParsedSystemLocale } from "~/helpers/systemLocale";
import { getDistributionChannel } from "~/helpers/distributionChannel";
import { osRelease as getOsRelease, osType as getOsType } from "~/system";
import { getVersionedRedirects } from "LLD/hooks/useVersionedStakePrograms";
import logger from "~/renderer/logger";
import type { State } from "~/renderer/reducers";
import {
  analyticsConsentInfoSelector,
  developerModeSelector,
  devicesModelListSelector,
  hasCompletedOnboardingSelector,
  hasOnboardedDeviceSelector,
  hasSeenAnalyticsOptInPromptSelector,
  languageSelector,
  lastSeenDeviceSelector,
  localeSelector,
  mevProtectionSelector,
  shareAnalyticsSelector,
  sharePersonalizedRecommendationsSelector,
  sidebarCollapsedSelector,
  trackingEnabledSelector,
} from "~/renderer/reducers/settings";
import { accountsSelector } from "../reducers/accounts";
import { shouldIncludeSegmentIdentity } from "./segmentIdentity";
import {
  onboardingIsSyncFlowSelector,
  onboardingReceiveFlowSelector,
  onboardingSyncFlowSelector,
} from "../reducers/onboarding";
import { getOnboardingStatusAttributes } from "./onboardingStatus";
import { hubStateSelector } from "@ledgerhq/live-common/postOnboarding/reducer";
import { getTotalStakeableAssets } from "@ledgerhq/live-common/domain/getTotalStakeableAssets";
import { getOnboardingCounterfeitWarningAttributes } from "@ledgerhq/live-common/analytics/featureFlagHelpers/onboardingCounterfeitWarning";
import { getWallet40Attributes } from "@ledgerhq/live-common/analytics/featureFlagHelpers/wallet40";
import { getNewSendFlowAttribute } from "@ledgerhq/live-common/analytics/featureFlagHelpers/newSendFlow";
import { getRecoverV2Attribute } from "@ledgerhq/live-common/analytics/featureFlagHelpers/recoverV2";
import { getRemoteABTestingAttributes } from "@ledgerhq/live-common/analytics/remoteABTesting/remoteABTestingAnalytics";
import { getLldWalletApiDeviceIntentSignAttributes } from "./getLldWalletApiDeviceIntentSignAttributes";
import { scrubAccountId } from "../helpers/scrubAccountId";
import { getContentAbTestTracking } from "@features/platform-content-ab-tests";
import { getNewSettingsTrackingValue } from "@features/flow-settings";

type ReduxStore = Redux.MiddlewareAPI<Redux.Dispatch<Redux.UnknownAction>, State>;

invariant(typeof window !== "undefined", "analytics/segment must be called on renderer thread");
const osType = getOsType();
const osVersion = getOsRelease();
const sessionId = uuid();
const getContext = () => ({
  ip: "0.0.0.0",
  page: {
    path: "/",
    referrer: "",
    search: "",
    title: "Ledger Live",
    url: "",
  },
});

let storeInstance: ReduxStore | null | undefined; // is the redux store. it's also used as a flag to know if analytics is on or off.
let analyticsInstance: AnalyticsBrowser | null = null;
let analyticsFeatureFlagMethod:
  | null
  | (<T extends FeatureId>(key: T) => Feature<Features[T]["params"]> | null);

export function setAnalyticsFeatureFlagMethod(method: typeof analyticsFeatureFlagMethod): void {
  analyticsFeatureFlagMethod = method;
}

const getLedgerSyncAttributes = (state: State) => {
  if (!analyticsFeatureFlagMethod) return false;
  const walletSync = analyticsFeatureFlagMethod("lldWalletSync");
  const ledgerSyncOptimisation = analyticsFeatureFlagMethod("lwdLedgerSyncOptimisation");
  const ledgerSyncDie = analyticsFeatureFlagMethod("lwdLedgerSyncDie");

  return {
    hasLedgerSync: !!walletSync?.enabled,
    ledgerSyncActivated: selectIsLedgerSyncActive(state),
    ledger_sync_revamp: !!ledgerSyncOptimisation?.enabled,
    ledger_sync_die: !!ledgerSyncDie?.enabled,
  };
};

const getMEVAttributes = (state: State) => {
  if (!analyticsFeatureFlagMethod) return false;

  const hasMEVActivated = mevProtectionSelector(state);

  return {
    MEVProtectionActivated: hasMEVActivated ? "Yes" : "No",
  };
};

const getMADAttributes = () => {
  if (!analyticsFeatureFlagMethod) return false;
  const madFeatureFlag = analyticsFeatureFlagMethod("lldModularDrawer");
  const rollout_phase = "INC2";

  const isEnabled = madFeatureFlag?.enabled ?? false;

  return {
    rollout_phase,
    isEnabled,
    add_account: madFeatureFlag?.params?.add_account ?? false,
    live_app: madFeatureFlag?.params?.live_app ?? false,
    live_apps_allowlist: madFeatureFlag?.params?.live_apps_allowlist,
    live_apps_blocklist: madFeatureFlag?.params?.live_apps_blocklist,
    receive_flow: madFeatureFlag?.params?.receive_flow ?? false,
    send_flow: madFeatureFlag?.params?.send_flow ?? false,
    isModularizationEnabled: madFeatureFlag?.params?.enableModularization ?? false,
    enableDialogDesktop: madFeatureFlag?.params?.enableDialogDesktop ?? false,
  };
};

const getBackupHubAttributes = () => {
  if (!analyticsFeatureFlagMethod) return {};
  const backupHub = analyticsFeatureFlagMethod("lwdBackupHub");

  return {
    lwdBackupHub: !!backupHub?.enabled,
  };
};

const getRecoverDetailedDrawerOnboardingAttributes = () => {
  if (!analyticsFeatureFlagMethod) return {};
  const recoverDetailedDrawer = analyticsFeatureFlagMethod("recoverDetailedDrawerOnboarding");

  return {
    recoverDetailedDrawerOnboarding: !!recoverDetailedDrawer?.enabled,
  };
};

const getProductTourAttributes = () => {
  if (!analyticsFeatureFlagMethod) return {};
  const productTour = analyticsFeatureFlagMethod("lwdProductTour");

  return {
    lwdProductTour: !!productTour?.enabled,
  };
};

const getLargeScreenUpsellAttributes = () => {
  if (!analyticsFeatureFlagMethod) return {};
  const flag = analyticsFeatureFlagMethod("largeScreenUpsell");
  const params = flag?.params;

  return {
    enabled: !!flag?.enabled,
    modalEnabled: !!params?.modal?.enabled,
    killThreshold: params?.modal?.killThreshold,
    cadenceDays: params?.modal?.cadenceDays,
    cooldownDays: params?.cooldownDays,
    discount: params?.discount,
  };
};

const getPtxAttributes = () => {
  if (!analyticsFeatureFlagMethod) return {};
  const fetchAdditionalCoins = analyticsFeatureFlagMethod("fetchAdditionalCoins");
  const stakingProviders = analyticsFeatureFlagMethod("ethStakingProviders");
  const rawStakePrograms = analyticsFeatureFlagMethod("stakePrograms");
  const ptxCard = analyticsFeatureFlagMethod("ptxCard");
  const ptxSwapLiveAppOnPortfolio = analyticsFeatureFlagMethod("ptxSwapLiveAppOnPortfolio");
  const ptxSwapLiveAppOnAsset = analyticsFeatureFlagMethod("ptxSwapLiveAppOnAsset");
  const ptxBorrowLiveApp = analyticsFeatureFlagMethod("ptxBorrowLiveApp");
  const stableSavings = analyticsFeatureFlagMethod("stableSavings");
  const ptxEarnCtaOnMobile = analyticsFeatureFlagMethod("ptxEarnCtaOnMobile");

  const isBatch1Enabled: boolean =
    !!fetchAdditionalCoins?.enabled && fetchAdditionalCoins?.params?.batch === 1;
  const isBatch2Enabled: boolean =
    !!fetchAdditionalCoins?.enabled && fetchAdditionalCoins?.params?.batch === 2;
  const isBatch3Enabled: boolean =
    !!fetchAdditionalCoins?.enabled && fetchAdditionalCoins?.params?.batch === 3;
  const stakingProvidersEnabled: number | string =
    !!stakingProviders?.enabled &&
    stakingProviders?.params &&
    stakingProviders?.params?.listProvider?.length > 0
      ? stakingProviders?.params?.listProvider.length
      : "flag not loaded";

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

  return {
    isBatch1Enabled,
    isBatch2Enabled,
    isBatch3Enabled,
    stakingProvidersEnabled,
    ptxCard: ptxCard?.enabled,
    ptxSwapLiveAppOnPortfolio: ptxSwapLiveAppOnPortfolio?.enabled,
    ptxSwapLiveAppOnAsset: ptxSwapLiveAppOnAsset?.enabled,
    borrowFeature: !!ptxBorrowLiveApp?.enabled,
    stableSavings: !!stableSavings?.enabled,
    ptxEarnCtaOnMobile: !!ptxEarnCtaOnMobile?.enabled,
    stablecoinYield,
    bitcoinYield,
    ethDepositScreen,
    stakingCurrenciesEnabled,
    partnerStakingCurrenciesEnabled,
  };
};

const getMandatoryProperties = (store: ReduxStore) => {
  const state = store.getState();
  const analyticsEnabled = shareAnalyticsSelector(state);
  const personalizedRecommendationsEnabled = sharePersonalizedRecommendationsSelector(state);
  const hasSeenAnalyticsOptInPrompt = hasSeenAnalyticsOptInPromptSelector(state);
  const devModeEnabled = developerModeSelector(state);
  const readOnlyMode = !hasOnboardedDeviceSelector(state);
  const analyticsInfo = analyticsConsentInfoSelector(state);
  const language = languageSelector(state);
  const abTests = getContentAbTestTracking(language);
  const newSettings = getNewSettingsTrackingValue(analyticsFeatureFlagMethod?.("newSettings"));
  const addAccountDeviceIntent =
    analyticsFeatureFlagMethod?.("addAccountDeviceIntent")?.enabled ?? false;
  return {
    devModeEnabled,
    optInAnalytics: analyticsEnabled,
    optInPersonalRecommendations: personalizedRecommendationsEnabled,
    hasSeenAnalyticsOptInPrompt,
    readOnlyMode,
    analyticsInfo,
    ab_tests: abTests,
    newSettings,
    addAccountDeviceIntent,
  };
};

const extraProperties = (store: ReduxStore) => {
  const state: State = store.getState();
  const mandatoryProperties = getMandatoryProperties(store);
  const language = languageSelector(state);
  const region = (localeSelector(state).split("-")[1] || "").toUpperCase() || null;
  const systemLocale = getParsedSystemLocale();
  const device = lastSeenDeviceSelector(state);
  const devices = devicesModelListSelector(state);
  const accounts = accountsSelector(state);
  const contactsAttributes = buildContactsGlobalProperties({
    contacts: selectContacts(state),
  });
  const contactsFeature = analyticsFeatureFlagMethod?.("lwdContacts") ?? { enabled: false };
  const { postOnboardingInProgress } = hubStateSelector(state);

  const isOnboardingReceiveFlow = onboardingReceiveFlowSelector(state);
  const isOnboardingSyncFlow = onboardingIsSyncFlowSelector(state);
  const onboardingSyncFlow = onboardingSyncFlowSelector(state);
  const isOnboardingFlow = isOnboardingReceiveFlow || isOnboardingSyncFlow;
  const readOnlyMode = !hasOnboardedDeviceSelector(state);
  const hasCompletedOnboarding = hasCompletedOnboardingSelector(state);

  const ptxAttributes = getPtxAttributes();
  const ldmkCosmosSigner = analyticsFeatureFlagMethod
    ? analyticsFeatureFlagMethod("ldmkCosmosSigner")
    : { enabled: false };
  const ldmkPolkadotSigner = analyticsFeatureFlagMethod
    ? analyticsFeatureFlagMethod("ldmkPolkadotSigner")
    : { enabled: false };
  const ldmkTronSigner = analyticsFeatureFlagMethod
    ? analyticsFeatureFlagMethod("ldmkTronSigner")
    : { enabled: false };

  const ledgerSyncAttributes = getLedgerSyncAttributes(state);
  const mevProtectionAttributes = getMEVAttributes(state);
  const madAttributes = getMADAttributes();
  const backupHubAttributes = getBackupHubAttributes();
  const recoverDetailedDrawerOnboardingAttributes = getRecoverDetailedDrawerOnboardingAttributes();
  const productTourAttributes = getProductTourAttributes();
  const largeScreenUpsellAttributes = getLargeScreenUpsellAttributes();

  const deviceInfo = device
    ? {
        modelId: device.modelId,
        deviceVersion: device.deviceInfo.version,
        deviceLanguage:
          device.deviceInfo?.languageId !== undefined
            ? idsToLanguage[device.deviceInfo.languageId]
            : undefined,
        appLength: device.apps?.length,
      }
    : {};
  const sidebarCollapsed = sidebarCollapsedSelector(state);

  const { combinedIds, stakeableAssets } = getTotalStakeableAssets(
    accounts,
    Array.isArray(ptxAttributes.stakingCurrenciesEnabled)
      ? ptxAttributes.stakingCurrenciesEnabled
      : [],
    Array.isArray(ptxAttributes.partnerStakingCurrenciesEnabled)
      ? ptxAttributes.partnerStakingCurrenciesEnabled
      : [],
  );
  const stakeableAssetsList = stakeableAssets.map(
    asset => `${asset.ticker} on ${asset.networkName}`,
  );

  const accountsWithFunds = getAccountsWithFunds(accounts);
  const blockchainWithFunds = getBlockchainsWithFunds(accounts);
  const tokenWithFunds = getTokensWithFunds(accounts);

  const wallet40Attributes = getWallet40Attributes(analyticsFeatureFlagMethod, "lwd");
  const onboardingWidgetFlag = analyticsFeatureFlagMethod?.("onboardingWidget");
  const onboardingCounterfeitWarningAttributes = getOnboardingCounterfeitWarningAttributes(
    analyticsFeatureFlagMethod,
    "lwd",
  );
  const newSendFlow = getNewSendFlowAttribute(analyticsFeatureFlagMethod);
  const recoverV2 = getRecoverV2Attribute(analyticsFeatureFlagMethod);
  const entryPointsServices = getServicesEntryPointsAttributes(
    analyticsFeatureFlagMethod?.("entryPointsServices"),
  );
  const agentIntent = getAgentIntentAttributes(analyticsFeatureFlagMethod?.("agentIntent"));
  const newReceive = getNewReceiveFlowAttributes(analyticsFeatureFlagMethod?.("newReceiveFlow"));
  const accountDetailFeature = analyticsFeatureFlagMethod?.("accountDetail");
  const accountDetail = accountDetailFeature?.enabled ?? false;
  const accountDetailAnalyticsBanner = isAccountDetailAnalyticsBannerEnabled(accountDetailFeature);
  const remoteABTestingAttributes = getRemoteABTestingAttributes(analyticsFeatureFlagMethod);
  const lldWalletApiDeviceIntentSignAttributes = getLldWalletApiDeviceIntentSignAttributes(
    analyticsFeatureFlagMethod?.("lldWalletApiDeviceIntentSign"),
  );
  const deviceIntentExchange = analyticsFeatureFlagMethod?.("lldWalletApiDeviceIntentExchange");
  const payAttributes = getPayAttributes(
    state,
    analyticsFeatureFlagMethod?.("lwdPayTab")?.enabled ?? false,
    accounts ?? [],
  );

  return {
    ...mandatoryProperties,
    appVersion: __APP_VERSION__,
    language,
    appLanguage: language, // Needed for braze
    region,
    environment: process.env.SEGMENT_TEST ? "test" : __DEV__ ? "development" : "production",
    platform: "desktop",
    distributionChannel: getDistributionChannel(),
    systemLanguage: systemLocale.language,
    systemRegion: systemLocale.region,
    osType,
    osVersion,
    sessionId,
    sidebarCollapsed,
    accountsWithFunds,
    blockchainWithFunds,
    ContactsAttributes: contactsFeature,
    ...contactsAttributes,
    tokenWithFunds,
    modelIdList: devices,
    ...ptxAttributes,
    ...deviceInfo,
    ...ledgerSyncAttributes,
    ...mevProtectionAttributes,
    ...backupHubAttributes,
    ...recoverDetailedDrawerOnboardingAttributes,
    ...productTourAttributes,
    largeScreenUpsellAttributes,
    madAttributes,
    // For tracking receive flow events during onboarding
    ...getOnboardingStatusAttributes(
      postOnboardingInProgress,
      isOnboardingFlow,
      onboardingSyncFlow,
      readOnlyMode,
      hasCompletedOnboarding,
    ),
    isLDMKCosmosSignerEnabled: ldmkCosmosSigner?.enabled,
    isLDMKPolkadotSignerEnabled: ldmkPolkadotSigner?.enabled,
    isLDMKTronSignerEnabled: ldmkTronSigner?.enabled,
    totalStakeableAssets: combinedIds.size,
    stakeableAssets: stakeableAssetsList,
    wallet40Attributes,
    ...payAttributes,
    ...getUserTrackingAttributes(accounts),
    finishOnboardingWidget: onboardingWidgetFlag?.enabled,
    ...onboardingCounterfeitWarningAttributes,
    newSendFlow,
    recoverV2,
    entryPointsServices,
    assetNewsFf: { enabled: analyticsFeatureFlagMethod?.("assetNews")?.enabled ?? false },
    avatarFf: { enabled: analyticsFeatureFlagMethod?.("avatar")?.enabled ?? false },
    agentIntent,
    newReceive,
    accountDetail,
    accountDetailAnalyticsBanner,
    ...remoteABTestingAttributes,
    ...deviceOnboardingTraits(analyticsFeatureFlagMethod?.("deviceOnboarding")),
    ...lldWalletApiDeviceIntentSignAttributes,
    lldWalletApiDeviceIntentExchangeEnabled: deviceIntentExchange?.enabled ?? false,
    lldWalletApiDeviceIntentExchangeVariant: deviceIntentExchange?.params?.variantId,
  };
};

setAnalytics({
  track: async (event, props) => {
    if (!analyticsInstance) {
      return "skipped_no_client";
    }
    await analyticsInstance.track(event, props, { context: getContext() });
  },
  log: (type: EventType, event, props) => {
    switch (type) {
      case "page":
        logger.analyticsPage(event, props);
        break;
      case "track":
        logger.analyticsTrack(event, props);
        break;
    }
  },
});

function initializeSegment() {
  if (analyticsInstance) return;

  const writeKey = process.env.SEGMENT_WRITE_KEY || "olBQc203GA3fXVa48rJB9c3826CY1axp";

  // Initialize Segment with cdnSettings to avoid fetching settings from CDN
  analyticsInstance = AnalyticsBrowser.load({
    writeKey,
    cdnSettings: {
      integrations: {
        "Segment.io": {
          apiKey: writeKey,
          apiHost: "api.segment.io/v1",
        },
      },
    },
  });
}

function getAnalytics(): AnalyticsBrowser | null {
  return analyticsInstance;
}
export const startAnalytics = async (store: ReduxStore) => {
  if (!store || (!process.env.SEGMENT_TEST && (getEnv("MOCK") || getEnv("PLAYWRIGHT_RUN")))) return;
  storeInstance = store;

  setEnabledFn(() => trackingEnabledSelector(store.getState()));
  setExtraPropsFn(() => extraProperties(store));
  setMandatoryExtraPropsFn(() => getMandatoryProperties(store));
  setPropsFilter(confidentialityFilter);

  const canBeTracked = trackingEnabledSelector(store.getState());
  if (!canBeTracked) return;

  const id = userIdSelector(store.getState()).exportUserIdForAnalytics();

  // Initialize Segment with the write key from config
  initializeSegment();

  const analytics = getAnalytics();
  if (!analytics) return;

  const allProperties = {
    ...extraProperties(store),
    userId: id,
    braze_external_id: id, // Needed for braze with this exact name
  };
  logger.analyticsStart(id, allProperties);
  identifyAndLogOverlay(analytics, id, allProperties);
};
const publishIdentifyOverlay = (userIdPresent: boolean, failed: boolean) => {
  const overlayProperties = failed ? { userIdPresent, failed: true } : { userIdPresent };
  publishAnalyticsEvent({
    eventName: "[Identify]",
    eventProperties: overlayProperties,
    eventPropertiesWithoutExtra: overlayProperties,
  });
};

const identifyAndLogOverlay = (
  analytics: AnalyticsBrowser,
  id: string | undefined,
  allProperties: Record<string, unknown>,
) => {
  void Promise.resolve()
    .then(() =>
      analytics.identify(id, allProperties, {
        context: getContext(),
      }),
    )
    .then(
      () => publishIdentifyOverlay(Boolean(id), false),
      () => publishIdentifyOverlay(Boolean(id), true),
    );
};

const confidentialityFilter = (properties?: Record<string, unknown> | null) => {
  const { account, parentAccount, page, source } = properties || {};
  const filterAccount = account
    ? {
        account:
          typeof account === "object" ? getDefaultAccountName(account as AccountLike) : account,
      }
    : {};
  const filterParentAccount = parentAccount
    ? {
        parentAccount:
          typeof parentAccount === "object"
            ? getDefaultAccountName(parentAccount as AccountLike)
            : parentAccount,
      }
    : {};

  const filterPage = page
    ? {
        page: typeof page === "string" ? scrubAccountId(page) : page,
      }
    : {};

  const filterSource = source
    ? {
        source: typeof source === "string" ? scrubAccountId(source) : source,
      }
    : {};

  return {
    ...properties,
    ...filterAccount,
    ...filterParentAccount,
    ...filterPage,
    ...filterSource,
  };
};

export interface UpdateIdentifyOptions {
  /** When true, send identify even when both analytics opt-ins are false (e.g. after analytics prompt "Refuse all"). */
  force?: boolean;
}

export const updateIdentify = async ({ force }: UpdateIdentifyOptions = { force: false }) => {
  if (!storeInstance) return;

  const state = storeInstance.getState();
  const canTrack = force || trackingEnabledSelector(state);
  if (!canTrack) return;

  let analytics = getAnalytics();
  if (!analytics) {
    initializeSegment();
    analytics = getAnalytics();

    // Unlikely scenario where we are unable to initialise the analytics instance
    if (!analytics) return;
  }

  const includeIdentity = shouldIncludeSegmentIdentity(state);
  const id = includeIdentity ? userIdSelector(state).exportUserIdForAnalytics() : undefined;

  const allProperties = {
    ...extraProperties(storeInstance),
    ...(id ? { userId: id, braze_external_id: id } : {}),
  };
  identifyAndLogOverlay(analytics, id, allProperties);
};
/** Ensure PTX flag attributes are set as soon as feature flags load */
runOnceWhen(() => !!analyticsFeatureFlagMethod && !!getAnalytics(), updateIdentify);
