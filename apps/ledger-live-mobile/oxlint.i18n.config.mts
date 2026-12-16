import { defineConfig } from "oxlint";
import { I18NEXT_PLUGIN } from "@support/lint/plugins";

export default defineConfig({
  categories: { correctness: "off" },
  plugins: [],
  jsPlugins: [I18NEXT_PLUGIN],
  options: { respectEslintDisableDirectives: false },
  ignorePatterns: ["node_modules", "src/locales", "generated", "scripts", "e2e/bridge", "*.min.js"],
  rules: {
    "i18next/no-literal-string": [
      "error",
      {
        "jsx-components": { include: [], exclude: [] },
        words: {
          exclude: [
            "\\s*[A-Z0-9≈•%!-:-@[-`{-~\\s]+\\s*",
            "\\s #LedgerLiveApp\\s*",
            "\\s*ledger.com/academy\\s*",
            "Baking Bad",
            "&minus;",
            "−",
          ],
        },
      },
    ],
  },
  overrides: [
    {
      files: [
        "src/**/*.test.{ts,tsx}",
        "src/screens/Settings/Debug/**/*",
        "src/mvvm/features/Settings/sections/debug/**/*",
        "src/screens/Settings/Developer/**/*",
        "src/mvvm/features/**/Debug/**/*",
        "src/screens/FeatureFlagsSettings/**/*",
        "src/mvvm/features/Settings/screens/Experimental/**/*",
        "src/components/PerformanceConsole/**/*",
        "src/components/CustomImage/TestImage.tsx",
        // TODO(LIVE-29434): drop once the translated DIE initializer view replaces this debug view.
        "src/mvvm/components/DeviceIntentExecutor/ContextInitializer/ContextInitializerView.tsx",
        "**/*Mock*",
        "__tests__/**/*",
        "src/**/__integrations__/**/*",
        "e2e/**/*",
      ],
      rules: { "i18next/no-literal-string": "off" },
    },
  ],
});
