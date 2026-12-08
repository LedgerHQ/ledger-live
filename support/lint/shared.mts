import { defineConfig } from "oxlint";
import base from "./base.mts";
import { I18N_JS_PLUGINS, I18N_OVERRIDES, I18N_RULES } from "./i18n.mts";
import { sliceSelectorsWaivers } from "./src/redux-slices.js";

const SLICE_SELECTORS_WAIVERS: string[] = ["shared/app-config", "shared/feature-flags"];

export default defineConfig({
  extends: [base],
  jsPlugins: I18N_JS_PLUGINS,
  rules: {
    "suffix-imports/no-platform-suffix": "error",
    "redux-slices/selectors-in-slice": "error",
    ...I18N_RULES,
  },
  overrides: [sliceSelectorsWaivers(SLICE_SELECTORS_WAIVERS), ...I18N_OVERRIDES],
});
