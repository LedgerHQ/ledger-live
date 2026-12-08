import type { DummyRuleMap, OxlintOverride } from "oxlint";
import { I18N_PLUGIN, LEDGER_I18N_PLUGIN } from "./plugins.mts";

const WORDS = {
  exclude: [
    "\\s*[A-Z0-9≈•%!-:-@[-`{-~\\s]+\\s*",
    "\\s #LedgerLiveApp\\s*",
    "\\s*ledger.com/academy\\s*",
    "Baking Bad",
    "&minus;",
    "−",
  ],
};

// What Mobile's `lint:i18n` runs.
export const I18N_JS_PLUGINS: string[] = [I18N_PLUGIN];

export const I18N_RULES: DummyRuleMap = {
  "i18next/no-literal-string": [
    "error",
    { "jsx-components": { include: [], exclude: [] }, words: WORDS },
  ],
};

// What the `domain`, `features-flow`, `features-platform` and `shared` presets run.
export const LAYER_I18N_JS_PLUGINS: string[] = [...I18N_JS_PLUGINS, LEDGER_I18N_PLUGIN];

export const LAYER_I18N_RULES: DummyRuleMap = {
  ...I18N_RULES,
  "ledger-i18n/no-literal-wording": ["error", { words: WORDS }],
};

export const LAYER_I18N_OVERRIDES: OxlintOverride[] = [
  {
    files: [
      "**/*.{test,spec}.*",
      "**/__tests__/**",
      "**/__integrations__/**",
      "**/__mocks__/**",
      "**/testing/**",
      "**/*.mock.*",
      "**/*.stories.*",
      "**/[Dd]ebug/**",
      "**/fixtures.*",
      "**/fixtures/**",
      "**/__fixtures__/**",
      "**/jest/**",
      "settings-debug/**",
      "device-mock-server/**",
    ],
    rules: { "i18next/no-literal-string": "off", "ledger-i18n/no-literal-wording": "off" },
  },
];
