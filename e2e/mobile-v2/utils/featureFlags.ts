import { parseExtraFeatureFlags } from "@ledgerhq/live-e2e-shared/featureFlagsJsonUtils";
import type { PartialFeatures } from "@shared/feature-flags";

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
