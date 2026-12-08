import lumen from "@ledgerhq/lumen-lint-plugin/oxlint";
import { defineConfig } from "oxlint";
import base from "./base.mts";
import { LAYER_I18N_JS_PLUGINS, LAYER_I18N_OVERRIDES, LAYER_I18N_RULES } from "./i18n.mts";
import { lumenWebLint } from "./lumen.mts";
import {
  ACCOUNT_DESCRIPTOR,
  ACCOUNT_DESCRIPTOR_EDGES,
  BIGNUMBER_NAMED_IMPORT,
  EXPO_CLIPBOARD,
  LIVE_COMMON_LIB,
  LODASH,
  NAVIGATOR_CLIPBOARD,
} from "./restricted-imports.mts";
import { sliceSelectorsWaivers } from "./src/redux-slices.js";

// Packages whose own config kept the React Compiler rules and `import/namespace` fatal. The rest
// of the layer has them as warnings and violates them today, so they stay fatal here only. Globs
// anchor to features/flow/, where the layer config re-exports this preset.
const FATAL_REACT_COMPILER = [
  "fear-and-greed",
  "market-banner",
  "pay-card",
  "pay-card-assets",
  "pay-card-auth",
  "pay-card-details",
  "pay-card-transactions",
  "pay-deposit",
];

// Packages that linted with `react/no-children-prop` off before this preset. Their test wrappers
// pass `children` in the props of `createElement(Provider, ...)`, which react-redux's types
// require. The rest of the layer had the rule fatal and keeps it.
const CHILDREN_PROP_IN_TESTS = ["flow-contacts-delete-contact", "flow-contacts-detail"];

// Package directories from the repo root, unlike the names above.
const SLICE_SELECTORS_WAIVERS: string[] = [
  "features/flow/account-detail-analytics-notice",
  "features/flow/pay-balance",
  "features/flow/pay-card-widget",
  "features/flow/pay-feature-tour",
  "features/flow/receive",
];

const RESTRICTED_PATHS = [LODASH, EXPO_CLIPBOARD, BIGNUMBER_NAMED_IMPORT];

// Globs anchor to features/flow/, like the names above.
const DESCRIPTOR_EDGES = ACCOUNT_DESCRIPTOR_EDGES.flatMap(pkg =>
  pkg.startsWith("features/flow/") ? [`${pkg.slice("features/flow/".length)}/**`] : [],
);

const lumenWeb = lumenWebLint({
  entryPoint: new URL("../../features/platform/style/tailwind.css", import.meta.url),
});

export default defineConfig({
  extends: [base],
  jsPlugins: LAYER_I18N_JS_PLUGINS,
  // The style package owns both the Tailwind entry point and the `tailwindcss` dependency.
  settings: lumenWeb.settings,
  rules: {
    // features/flow is the strictest layer in the repo and wants `any` to be fatal.
    "typescript/no-explicit-any": "error",
    // Shadowing is idiomatic in the hook-heavy code here.
    "eslint/no-shadow": "off",
    "eslint/no-restricted-imports": [
      "error",
      {
        paths: [...RESTRICTED_PATHS, ...ACCOUNT_DESCRIPTOR],
        patterns: [LIVE_COMMON_LIB],
      },
    ],
    "eslint/no-restricted-properties": ["error", NAVIGATOR_CLIPBOARD],
    "react-hooks/exhaustive-deps": [
      "error",
      {
        additionalHooks: "(useInViewContext|useAnimatedStyle|useDerivedValue|useAnimatedProps)",
      },
    ],
    // Test structure is fatal here, as every flow config had it.
    "jest/no-export": "error",
    "jest/no-standalone-expect": "error",
    "jest/valid-describe-callback": "error",
    "jest/valid-expect": "error",
    "suffix-imports/no-platform-suffix": "error",
    "redux-slices/selectors-in-slice": "error",
    ...LAYER_I18N_RULES,
  },
  overrides: [
    ...LAYER_I18N_OVERRIDES,
    {
      // A placeholder no app consumes yet, so no catalog can hold its keys. Translate it when one does.
      files: ["market-banner/**"],
      rules: { "ledger-i18n/no-literal-wording": "off" },
    },
    {
      files: FATAL_REACT_COMPILER.map(pkg => `${pkg}/**`),
      rules: {
        "import/namespace": "error",
        "react/globals": "error",
        "react/immutability": "error",
        "react/preserve-manual-memoization": "error",
        "react/purity": "error",
        "react/refs": "error",
        "react/set-state-in-effect": "error",
        "react/set-state-in-render": "error",
        "react/static-components": "error",
        "react/use-memo": "error",
      },
    },
    {
      files: CHILDREN_PROP_IN_TESTS.flatMap(pkg => [
        `${pkg}/**/*.test.{ts,tsx}`,
        `${pkg}/**/__tests__/**`,
      ]),
      rules: { "react/no-children-prop": "off" },
    },
    sliceSelectorsWaivers(SLICE_SELECTORS_WAIVERS),
    {
      files: DESCRIPTOR_EDGES,
      rules: {
        "eslint/no-restricted-imports": [
          "error",
          { paths: RESTRICTED_PATHS, patterns: [LIVE_COMMON_LIB] },
        ],
      },
    },
    {
      // Tailwind only runs on web; native styles go through Lumen's RN components.
      files: ["**/*.web.{ts,tsx}"],
      jsPlugins: lumenWeb.jsPlugins,
      rules: lumenWeb.rules,
    },
    {
      files: ["**/*.native.{ts,tsx}"],
      jsPlugins: lumen.configs.reactnative.recommended.jsPlugins,
      rules: lumen.configs.reactnative.recommended.rules,
    },
  ],
});
