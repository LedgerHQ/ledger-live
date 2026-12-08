import { defineConfig } from "oxlint";
import { I18N_JS_PLUGINS, I18N_RULES } from "@support/lint/i18n";

export default defineConfig({
  plugins: [],
  categories: {},
  jsPlugins: I18N_JS_PLUGINS,
  rules: I18N_RULES,
  ignorePatterns: ["node_modules", "src/locales", "generated", "*.min.js"],
  overrides: [
    {
      files: [
        "src/**/*.test.{ts,tsx}",
        "src/screens/Settings/Debug/**/*",
        "src/mvvm/features/**/Debug/**/*",
        "src/screens/FeatureFlagsSettings/**/*",
        "src/components/AnalyticsConsole/**/*",
        "src/screens/Settings/Experimental/**/*",
        "src/components/PerformanceConsole/**/*",
        "src/components/CustomImage/TestImage.tsx",
        // TODO(LIVE-29434): drop this entry once the polished, translated DIE initializer view ships.
        "src/mvvm/components/DeviceIntentExecutor/ContextInitializer/ContextInitializerView.tsx",
        "**/*Mock*",
        "src/**/__integrations__/**/*",
      ],
      rules: { "i18next/no-literal-string": "off" },
    },
  ],
});
