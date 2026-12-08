import type { DummyRuleMap, OxlintOverride } from "oxlint";
import { I18N_PLUGIN } from "./plugins.mts";

export const I18N_JS_PLUGINS: string[] = [I18N_PLUGIN];

export const I18N_RULES: DummyRuleMap = {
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
};

export const I18N_OVERRIDES: OxlintOverride[] = [
  {
    files: [
      "**/*.{test,spec}.*",
      "**/__tests__/**",
      "**/__integrations__/**",
      "**/__mocks__/**",
      "**/testing/**",
      "**/*.mock.*",
      "**/*.stories.*",
      "**/Debug/**",
      "settings-debug/**",
      "device-mock-server/**",
    ],
    rules: { "i18next/no-literal-string": "off" },
  },
];
