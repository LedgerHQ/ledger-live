import { parseExtraFeatureFlags } from "@ledgerhq/live-e2e-shared/featureFlagsJsonUtils";
import type { FeatureId, PartialFeatures } from "@shared/feature-flags";
import logger from "@wdio/logger";

const ffLogger = logger("Feature Flags");

const DEFAULT_FEATURE_FLAGS: PartialFeatures = {
  brazePushNotifications: { enabled: false },
  releaseTour: { enabled: false },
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

/** Keyed by the value of `E2E_MOBILE_FEATURE_FLAGS`; an unknown value selects no preset. */
const FEATURE_FLAG_PRESETS: Record<string, PartialFeatures> = {
  "new-receive": { newReceiveFlow: { enabled: true, params: { excludedCurrencyIds: [] } } },
  "account-detail": { accountDetail: { enabled: true } },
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
 * them. An empty or invalid payload clears the snapshot instead of keeping the previous one.
 */
export function setAppliedFeatureFlags(rawFlags: string): void {
  const state = driver.capabilities["custom:state"];
  if (!rawFlags) {
    ffLogger.warn("The app returned no feature flags, isFeatureEnabled() now returns false");
    state.featureFlags = undefined;
    return;
  }
  try {
    const flags: PartialFeatures = JSON.parse(rawFlags);
    state.featureFlags = flags;
  } catch (error) {
    ffLogger.warn(`Failed to parse feature flags from the app: ${error}`);
    state.featureFlags = undefined;
  }
}

export const getAppliedFeatureFlags = (): PartialFeatures | undefined =>
  driver.capabilities["custom:state"]?.featureFlags;

/** Whether the flag is on in the app, for page objects that adapt to it. */
export const isFeatureEnabled = (feature: FeatureId): boolean =>
  getAppliedFeatureFlags()?.[feature]?.enabled === true;
