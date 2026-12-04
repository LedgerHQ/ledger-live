import { LEGACY_UI_PLUGIN } from "./plugins.mts";
import type { LegacyUiOptions } from "./src/legacy-ui.mts";

/**
 * The `jsPlugins` and `rules` entries that turn the two legacy-ui rules on for an app, with the same options.
 * An app config spreads each key into its own, as it does for `coinFamiliesLint`. The files allowed to keep
 * their legacy imports are listed in `src/legacy-ui-waivers.mts`.
 */
export function legacyUiLint(options: LegacyUiOptions) {
  const rule = ["error", options] as ["error", LegacyUiOptions];
  return {
    jsPlugins: [LEGACY_UI_PLUGIN],
    rules: {
      "legacy-ui/no-legacy-import": rule,
      "legacy-ui/no-banned-component": rule,
    },
  };
}
