import { parseExtraFeatureFlags } from "@ledgerhq/live-e2e-shared/featureFlagsJsonUtils";
import { Page } from "@playwright/test";

import type { FeatureId, PartialFeatures } from "@shared/feature-flags";

export const getFeatureFlags = async (page: Page): Promise<PartialFeatures> => {
  const featureFlags = await page.evaluate(() => {
    return window.getAllFeatureFlags("en");
  });
  return featureFlags as PartialFeatures;
};

export const isAccountDetailEnabled = async (page: Page) =>
  (await getFeatureFlags(page)).accountDetail?.enabled === true;

export const isNewReceiveFlowEnabled = async (page: Page) =>
  (await getFeatureFlags(page)).newReceiveFlow?.enabled === true;

export const isNewSettingsEnabled = async (page: Page) =>
  (await getFeatureFlags(page)).newSettings?.enabled === true;

export const useLocalEarnManifest = process.env.USE_LOCAL_EARN_MANIFEST === "1";

// Keeps the "Help us improve Ledger" consent prompt from interrupting portfolio-landing flows.
export const FF_ANALYTICS_OPTIN_DISABLED = {
  analyticsOptIn: { enabled: false },
} satisfies PartialFeatures;

export const FF_ADD_ACCOUNT_DEVICE_INTENT_ENABLED = {
  addAccountDeviceIntent: { enabled: true, params: { excludedCurrencyIds: [] } },
} satisfies PartialFeatures;

export const FF_ADD_ACCOUNT_DEVICE_INTENT_DISABLED = {
  addAccountDeviceIntent: { enabled: false },
} satisfies PartialFeatures;

// Onboarding specs run on the Welcome analytics opt-in screen production shows (V2, not the legacy drawer).
export const FF_ANALYTICS_OPT_IN_SCREEN_V2 = {
  lwdAnalyticsOptInScreenV2: { enabled: true },
} satisfies PartialFeatures;

// Device onboarding specs end on the Wallet.
export const FF_DEVICE_ONBOARDING = {
  ...FF_ANALYTICS_OPT_IN_SCREEN_V2,
  recoverUpsellPostOnboarding: { enabled: false },
  lwdProductTour: { enabled: true },
  lldLedgerSyncEntryPoints: {
    enabled: true,
    params: {
      onboarding: true,
      manager: true,
      accounts: true,
      settings: true,
      postOnboarding: true,
      sendFlow: true,
    },
  },
} satisfies PartialFeatures;

type DeviceOnboardingFunnelOptions = {
  offerLedgerSync?: boolean;
  connectSeededDevice?: boolean;
  connectUnseededDevice?: boolean;
};

// The `deviceOnboarding` flag the mobile funnel specs pin (e2e/mobile/specs/onboarding/deviceOnboarding.ts).
export const deviceOnboardingFunnelFlags = ({
  offerLedgerSync = true,
  connectSeededDevice = true,
  connectUnseededDevice = false,
}: DeviceOnboardingFunnelOptions = {}) =>
  ({
    deviceOnboarding: {
      enabled: true,
      params: {
        offerLedgerSync,
        connectSeededDevice,
        connectUnseededDevice,
        unifiedEntryPoints: false,
        recover: true,
      },
    },
  }) satisfies PartialFeatures;

type DeviceOnboardingUnseededOptions = {
  offerLedgerSync?: boolean;
  counterfeitWarning?: boolean;
  counterfeitWarningTouchscreens?: boolean;
  recoverPitch?: boolean;
  recoverDetails?: boolean;
};

// The unseeded device funnel. Every option is off by default, so a spec only gets the screens it tests.
export const deviceOnboardingUnseededFlags = ({
  offerLedgerSync = false,
  counterfeitWarning = false,
  counterfeitWarningTouchscreens = false,
  recoverPitch = false,
  recoverDetails = false,
}: DeviceOnboardingUnseededOptions = {}) =>
  ({
    ...FF_ANALYTICS_OPT_IN_SCREEN_V2,
    ...deviceOnboardingFunnelFlags({
      offerLedgerSync,
      connectSeededDevice: false,
      connectUnseededDevice: true,
    }),
    lwdOnboardingCounterfeitWarning: { enabled: counterfeitWarning },
    lwdOnboardingCounterfeitWarningTouchscreens: { enabled: counterfeitWarningTouchscreens },
    protectServicesDesktop: { enabled: recoverPitch },
    recoverDetailedDrawerOnboarding: { enabled: recoverDetails },
    recoverUpsellPostOnboarding: { enabled: false },
  }) satisfies PartialFeatures;

// Wallet 4.0 without analytics consent; pins flags that would block the finish-onboarding widget.
export const FF_POST_ONBOARDING_MOCK_DESKTOP = {
  ...FF_ANALYTICS_OPTIN_DISABLED,
  onboardingWidget: { enabled: true },
  protectServicesDesktop: { enabled: false },
  lwdProductTour: { enabled: false },
  lldLedgerSyncEntryPoints: { enabled: false },
} satisfies PartialFeatures;

export const FF_ENTRY_POINTS_SERVICES_BORROW = {
  entryPointsServices: { enabled: true, params: { services: ["borrow"] } },
} satisfies PartialFeatures;

export const FF_ENTRY_POINTS_SERVICES_DISABLED = {
  entryPointsServices: { enabled: false },
} satisfies PartialFeatures;

export const FF_BORROW_DESKTOP = {
  ptxBorrowLiveApp: {
    enabled: true,
    params: { manifest_id: "borrow" },
  },
} satisfies PartialFeatures;

const PERPS_LIVE_APP_STG_MANIFEST_ID = "perps-live-app-stg";
const PERPS_LIVE_APP_MANIFEST_ID =
  process.env.PERPS_LIVE_APP_MANIFEST_ID || PERPS_LIVE_APP_STG_MANIFEST_ID;
export const IS_PERPS_LIVE_APP_STAGING =
  PERPS_LIVE_APP_MANIFEST_ID === PERPS_LIVE_APP_STG_MANIFEST_ID;

export const FF_PERPS_DESKTOP = {
  ptxPerpsLiveApp: {
    enabled: true,
    params: { manifest_id: PERPS_LIVE_APP_MANIFEST_ID },
  },
  currencyHypercore: { enabled: true },
} satisfies PartialFeatures;

// TODO: staging only; pick manifest by build type in setup-e2e-env.
const PREDICTIONS_LIVE_APP_MANIFEST_ID =
  process.env.PREDICTIONS_LIVE_APP_MANIFEST_ID || "predictions-live-app-stg";

export const FF_PREDICTIONS_DESKTOP = {
  entryPointsServices: { enabled: true, params: { services: ["predictions"] } },
  ptxPredictionsLiveAppDesktop: {
    enabled: true,
    params: { manifest_id: PREDICTIONS_LIVE_APP_MANIFEST_ID },
  },
} satisfies PartialFeatures;

export const FF_EARN_V2_DESKTOP = {
  ...(useLocalEarnManifest && {
    ptxEarnLiveApp: {
      enabled: true,
      params: { manifest_id: "earn-local-manifest" },
    },
  }),
  ptxEarnUi: { enabled: true, params: { value: "v2" } },
} satisfies PartialFeatures;

export const FF_EARN_V2_DESKTOP_WITH_SIMULATOR = {
  ...FF_EARN_V2_DESKTOP,
  lwdWallet40: {
    enabled: true,
    params: {
      lazyOnboarding: true,
      brazePlacement: true,
      earnUpselling: true,
      earnSimulator: true,
    },
  },
} satisfies PartialFeatures;

export const FF_SOL_EARN_STAKING_DISABLED = {
  ptxEarnSolStaking: { enabled: false },
} satisfies PartialFeatures;

export const FF_SOL_EARN_STAKING_ENABLED = {
  ptxEarnSolStaking: { enabled: true },
} satisfies PartialFeatures;

export const FF_STAKE_PROGRAMS_MODAL = {
  stakePrograms: {
    enabled: true,
    params: {
      list: ["cosmos", "sei_evm"],
      redirects: {
        "ethereum/erc20/usd__coin": {
          platform: "earn",
          name: "Earn - Deposit",
          queryParams: {
            cryptoAssetId: "ethereum/erc20/usd__coin",
            intent: "deposit",
            deposit: "stablecoin",
          },
        },
        ethereum: {
          platform: "earn",
          name: "Earn - Deposit",
          queryParams: {
            cryptoAssetId: "ethereum",
            intent: "deposit",
            ethDepositCohort: "basic_sorting",
          },
        },
      },
    },
  },
} satisfies PartialFeatures;

// The earn-live-app routes deposits to /v2/{os}/deposit only when swapToEarn is enabled, so
// deposit specs pin it explicitly instead of inheriting the Remote Config value.
export const FF_SWAP_TO_EARN_ENABLED = {
  swapToEarn: { enabled: true },
} satisfies PartialFeatures;

export const FF_SWAP_TO_EARN_DISABLED = {
  swapToEarn: { enabled: false },
} satisfies PartialFeatures;

// Mina staking is unreleased, so the currency is absent from the remote stakePrograms list. The
// account header only keeps a "Stake" action when getCanStakeUsingLedgerLive is true, so without
// this the Earn button never renders.
export const FF_MINA_STAKING_ENABLED = {
  stakePrograms: {
    enabled: true,
    params: {
      list: ["mina"],
      redirects: {},
    },
  },
} satisfies PartialFeatures;

export const FF_BABYLON_STAKING_ENABLED = {
  currencyBabylon: { enabled: true },
  stakePrograms: {
    enabled: true,
    params: {
      list: ["babylon"],
      redirects: {},
    },
  },
} satisfies PartialFeatures;

export const FF_NEW_SEND_FLOW_DISABLED = {
  newSendFlow: {
    enabled: false,
    params: {
      families: [],
      excludedCurrencyIds: [],
    },
  },
} satisfies PartialFeatures;

// Keep this scope synchronized with the LWD production Firebase configuration.
export const FF_NEW_SEND_FLOW_ENABLED = {
  newSendFlow: {
    enabled: true,
    params: {
      families: [
        "evm",
        "bitcoin",
        "solana",
        "xrp",
        "stellar",
        "cosmos",
        "polkadot",
        "near",
        "sui",
        "tezos",
        "vechain",
        "algorand",
        "tron",
        "cardano",
        "ton",
        "internet_computer",
        "filecoin",
        "aleo",
      ],
      excludedCurrencyIds: ["zcash", "dash"],
    },
  },
} satisfies PartialFeatures;

// Zcash is outside the production rollout above, so its shielded send flow needs its own preset.
export const FF_NEW_SEND_FLOW_ZCASH_SHIELDED_ENABLED = {
  newSendFlow: {
    enabled: true,
    params: {
      families: [...FF_NEW_SEND_FLOW_ENABLED.newSendFlow.params.families, "zcash"],
      excludedCurrencyIds: ["dash"],
    },
  },
  zcashShielded: { enabled: true },
} satisfies PartialFeatures;

export const FF_NEW_RECEIVE_FLOW = {
  newReceiveFlow: { enabled: true, params: { excludedCurrencyIds: [] } },
} satisfies PartialFeatures;

export const FF_ACCOUNT_DETAIL_ENABLED = {
  accountDetail: { enabled: true, params: { excludedCurrencyIds: [] } },
} satisfies PartialFeatures;

export const FF_NEW_SEND_FLOW_FIRST_INTERACTION_BANNER_ENABLED = {
  newSendFlowFirstInteractionBanner: { enabled: true },
} satisfies PartialFeatures;

export const FF_LWD_CONTACTS_ENABLED = {
  lwdContacts: {
    enabled: true,
    params: { newBadge: false, eligibleAddressFamilies: ["evm", "tron"] },
  },
} satisfies PartialFeatures;

export const FF_NEW_SETTINGS_ENABLED = {
  newSettings: { enabled: true },
} satisfies PartialFeatures;

export const getMergedFeatureFlags = ({
  testFlags,
}: { testFlags?: PartialFeatures } = {}): PartialFeatures => {
  const ffPresetMap: Record<string, PartialFeatures> = {
    /*
     * The keys here are the values of the `E2E_DESKTOP_FEATURE_FLAGS` environment variable.
     * We can add more mappings here in the future to test different feature flag combinations.
     * For the GitHub Actions workflow we can add options and leave the input variable name as is.
     * This will reduce friction and provide CI stability for any callers of the workflow.
     * PLEASE NOTE: non-existing keys will return 'undefined' which spreads to an empty object.
     */
    "new-receive": FF_NEW_RECEIVE_FLOW,
    "account-detail": FF_ACCOUNT_DETAIL_ENABLED,
    "new-settings": FF_NEW_SETTINGS_ENABLED,
  };

  const defaultFlags: PartialFeatures = {
    // explicit defaults
    newReceiveFlow: { enabled: false },
    newSettings: { enabled: true },
    onboardingWidget: { enabled: true },
    largeScreenUpsell: { enabled: false },
    releaseTour: { enabled: false },
    lldModularDrawer: {
      enabled: true,
      params: {
        add_account: true,
        live_app: true,
        receive_flow: false,
        send_flow: false,
        enableModularization: true,
        enableDialogDesktop: true,
        searchDebounceTime: 300,
        backendEnvironment: "PROD",
        live_apps_allowlist: [],
        live_apps_blocklist: [],
      },
    },
    ...FF_NEW_SEND_FLOW_FIRST_INTERACTION_BANNER_ENABLED,
    // any flags from env variable (if set)
    ...ffPresetMap[process.env.E2E_DESKTOP_FEATURE_FLAGS || ""],
  };

  // parse JSON override flags for any overrides
  const jsonOverrideFlags: PartialFeatures = parseExtraFeatureFlags<PartialFeatures>(
    process.env.E2E_FEATURE_FLAGS_JSON,
  );

  return {
    // use spread to override duplicate keys (last one wins)
    ...defaultFlags,
    ...jsonOverrideFlags,
    ...testFlags,
  };
};

export const isFeatureFlagEnabled = (flags: PartialFeatures, key: FeatureId): boolean =>
  flags[key]?.enabled === true;

export const isNewSettingsFlagEnabled = (testFlags?: PartialFeatures): boolean =>
  isFeatureFlagEnabled(getMergedFeatureFlags({ testFlags }), "newSettings");
