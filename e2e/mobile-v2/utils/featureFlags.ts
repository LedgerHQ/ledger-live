import { parseExtraFeatureFlags } from "@ledgerhq/live-e2e-shared/featureFlagsJsonUtils";
import type { FeatureId, PartialFeatures } from "@shared/feature-flags";

const DEFAULT_FEATURE_FLAGS: PartialFeatures = {
  newSettings: { enabled: true },
  brazePushNotifications: { enabled: false },
  releaseTour: { enabled: false },
  addAccountDeviceIntent: { enabled: false },
  llmModularDrawer: {
    enabled: true,
    params: {
      add_account: true,
      live_app: true,
      live_apps_allowlist: [],
      live_apps_blocklist: ["revoke-cash"],
      receive_flow: true,
      send_flow: false,
      enableModularization: true,
      searchDebounceTime: 300,
      backendEnvironment: "PROD",
    },
  },
};

export const FF_LEDGER_SYNC_DISABLED = {
  llmWalletSync: { enabled: false },
} satisfies PartialFeatures;

export const FF_PASSWORD_REVAMP = {
  lwmPasswordRevamp: { enabled: true },
} satisfies PartialFeatures;

export const FF_NEW_SEND_FLOW_DISABLED = {
  newSendFlow: { enabled: false },
} satisfies PartialFeatures;

export const FF_NEW_SEND_FLOW_ENABLED = {
  newSendFlow: {
    enabled: true,
    params: {
      families: [
        "cosmos",
        "polkadot",
        "evm",
        "algorand",
        "solana",
        "tron",
        "stellar",
        "xrp",
        "aleo",
      ],
      excludedCurrencyIds: [],
    },
  },
  newSendFlowFirstInteractionBanner: { enabled: true },
} satisfies PartialFeatures;

/** Keyed by the value of `E2E_MOBILE_FEATURE_FLAGS`; an unknown value selects no preset. */
const FEATURE_FLAG_PRESETS: Record<string, PartialFeatures> = {
  "new-receive": { newReceiveFlow: { enabled: true, params: { excludedCurrencyIds: [] } } },
  "account-detail": { accountDetail: { enabled: true } },
  "new-settings": { newSettings: { enabled: true } },
};

/**
 * Flags in the order the E2E conventions define, a later layer replacing the same key:
 * the defaults, the `E2E_MOBILE_FEATURE_FLAGS` preset, `E2E_FEATURE_FLAGS_JSON`, the test's flags.
 */
export function getMergedFeatureFlags(testFlags?: PartialFeatures): PartialFeatures {
  return {
    ...DEFAULT_FEATURE_FLAGS,
    ...FEATURE_FLAG_PRESETS[process.env.E2E_MOBILE_FEATURE_FLAGS || ""],
    ...parseExtraFeatureFlags<PartialFeatures>(process.env.E2E_FEATURE_FLAGS_JSON),
    ...testFlags,
  };
}

/**
 * Stores the flags the app resolved (defaults, Firebase and overrides) as `getFlags()` returned
 * them. Throws on an empty or invalid payload, so a test fails here and not on the wrong screen.
 */
export function setAppliedFeatureFlags(rawFlags: string): void {
  const state = driver.capabilities["custom:state"];
  state.featureFlags = undefined;
  if (!rawFlags) {
    throw new Error("The app returned no feature flags: the getFlags bridge call timed out");
  }
  try {
    const flags: PartialFeatures = JSON.parse(rawFlags);
    state.featureFlags = flags;
  } catch (error) {
    throw new Error("The app returned feature flags that are not valid JSON", { cause: error });
  }
}

export const getAppliedFeatureFlags = (): PartialFeatures | undefined =>
  driver.capabilities["custom:state"]?.featureFlags;

/** Whether the flag is on in the app, for page objects that adapt to it. */
export const isFeatureEnabled = (feature: FeatureId): boolean =>
  getAppliedFeatureFlags()?.[feature]?.enabled === true;

export function isFeatureEnabledForCurrency(
  feature: "accountDetail" | "newReceiveFlow",
  currencyId: string,
): boolean {
  const flag = getAppliedFeatureFlags()?.[feature];
  return flag?.enabled === true && !flag.params?.excludedCurrencyIds?.includes(currencyId);
}
