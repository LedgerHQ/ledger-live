import { defineConfig } from "oxlint";
import base from "./base.mts";
import { I18N_JS_PLUGINS, I18N_OVERRIDES, I18N_RULES } from "./i18n.mts";

export default defineConfig({
  extends: [base],
  jsPlugins: I18N_JS_PLUGINS,
  rules: I18N_RULES,
  overrides: I18N_OVERRIDES,
});
