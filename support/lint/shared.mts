import { defineConfig } from "oxlint";
import base from "./base.mts";
import { LAYER_I18N_JS_PLUGINS, LAYER_I18N_OVERRIDES, LAYER_I18N_RULES } from "./i18n.mts";
import { sliceSelectorsWaivers } from "./src/redux-slices.js";

const SLICE_SELECTORS_WAIVERS: string[] = ["shared/app-config", "shared/feature-flags"];

export default defineConfig({
  extends: [base],
  jsPlugins: LAYER_I18N_JS_PLUGINS,
  rules: {
    "suffix-imports/no-platform-suffix": "error",
    "redux-slices/selectors-in-slice": "error",
    ...LAYER_I18N_RULES,
  },
  overrides: [sliceSelectorsWaivers(SLICE_SELECTORS_WAIVERS), ...LAYER_I18N_OVERRIDES],
});
