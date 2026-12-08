import { defineConfig } from "oxlint";
import base from "./base.mts";
import { LAYER_I18N_JS_PLUGINS, LAYER_I18N_OVERRIDES, LAYER_I18N_RULES } from "./i18n.mts";

export default defineConfig({
  extends: [base],
  jsPlugins: LAYER_I18N_JS_PLUGINS,
  rules: LAYER_I18N_RULES,
  overrides: LAYER_I18N_OVERRIDES,
});
