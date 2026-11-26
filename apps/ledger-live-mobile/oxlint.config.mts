import { defineConfig } from "oxlint";
import {
  ACCOUNT_DATA_SETUP_FILES,
  ACCOUNT_DATA_SOURCES,
  ACCOUNT_DESCRIPTOR,
  BIGNUMBER_NAMED_IMPORT,
  EXPO_CLIPBOARD,
  LIVE_COMMON_CURRENCY_ACCESSORS,
  LIVE_COMMON_FEATURE_FLAGS,
  LIVE_COMMON_LIB,
  LODASH,
  NAVIGATOR_CLIPBOARD,
  WALLET_FRAMEWORK_CURRENCY_TYPES,
} from "@support/lint/restricted-imports";
import { SUFFIX_IMPORTS_PLUGIN } from "@support/lint/plugins";
import { coinFamiliesLint } from "@support/lint/coin-families";
import { legacyUiLint } from "@support/lint/legacy-ui";

const coinFamilies = coinFamiliesLint({ familiesDir: "src/families", barrel: "forbidden" });

const legacyUi = legacyUiLint({
  modules: ["@ledgerhq/native-ui", "styled-components"],
});

const MVVM_ALIAS = {
  group: ["~/mvvm", "~/mvvm/*", "~/mvvm/**"],
  message: "Use 'LLM' alias instead of '~/mvvm'. Replace '~/mvvm' with 'LLM' in your imports.",
};

// Ledger Sync trust goes through the key ring packages: the v1 protocol stays behind them.
const KEY_RING_SECRET_PATHS = [
  {
    name: "@domain/entity-key-ring",
    importNames: ["selectKeyRingSecrets"],
    message:
      "The member key and the Ledger Sync key stay in @features/platform-key-ring. Read a meaning with selectIsLedgerSyncActive, selectIsKeyRingMember or selectKeyRingTreeId, or pass selectKeyRingSession to the key ring client.",
  },
  {
    name: "@domain/entity-key-ring",
    importNames: ["keyRingStateImported", "keyRingReset", "keyRingTreeSet", "keyRingMemberKeySet"],
    message:
      "Store key ring results through @features/platform-key-ring: importPersistedKeyRingState, resetKeyRingState, commitKeyRingTree, commitKeyRingMemberKey.",
  },
];
// The persisted value is opaque; only the persistence files write it.
const KEY_RING_PERSISTENCE_LENS_PATHS = [
  "@features/platform-key-ring",
  "@features/platform-key-ring/store",
  "@features/platform-key-ring/persistence",
].map(name => ({
  name,
  importNames: ["selectPersistedKeyRingState"],
  message: "Only the app persistence files write the key ring state to disk.",
}));
// The Ledger Sync flow owns these key ring operations: screens go through it.
const KEY_RING_FLOW_PATHS = [
  {
    name: "@features/platform-key-ring",
    importNames: [
      "acceptLedgerSyncResult",
      "fetchKeyRingServiceStatus",
      "isKeyRingError",
      "keyRingErrorForDisplay",
      "KeyRingPairingClosedError",
    ],
    message:
      "Use @features/flow-ledger-sync: useLedgerSyncResultAcceptance, useLedgerSyncServiceStatus, ledgerSyncErrorForDisplay and its pairing and recovery hooks.",
  },
];
const KEY_RING_PATHS = [
  ...KEY_RING_SECRET_PATHS,
  ...KEY_RING_PERSISTENCE_LENS_PATHS,
  ...KEY_RING_FLOW_PATHS,
];
const KEY_RING_PERSISTENCE_FILES = [
  "src/db.ts",
  "src/components/DBSave.ts",
  "src/context/LedgerStore.tsx",
];
const KEY_RING_PATTERNS = [
  {
    group: ["@ledgerhq/ledger-key-ring-protocol", "@ledgerhq/ledger-key-ring-protocol/*"],
    message:
      "Use @features/platform-key-ring (KeyRingClient, session, state actions, intents, identity provider) and @domain/entity-key-ring (slice, selectors).",
  },
  {
    group: ["@ledgerhq/hw-ledger-key-ring-protocol", "@ledgerhq/hw-ledger-key-ring-protocol/*"],
    message: "Use getKeyRingDeviceRequirement from @features/platform-key-ring.",
  },
];

const BASE_RESTRICTED_PATHS = [
  LODASH,
  BIGNUMBER_NAMED_IMPORT,
  EXPO_CLIPBOARD,
  ...WALLET_FRAMEWORK_CURRENCY_TYPES,
  ...ACCOUNT_DESCRIPTOR,
];
const RESTRICTED_PATHS = [...BASE_RESTRICTED_PATHS, ...KEY_RING_PATHS];

// Test and debug files may import these directly.
const APP_INSTANCE_PATHS = [
  {
    name: "react-redux",
    importNames: ["useSelector", "useDispatch", "useStore"],
    message:
      "Import typed hooks from '~/context/hooks' instead of 'react-redux' to ensure proper TypeScript typing.",
  },
  {
    name: "reselect",
    importNames: ["createStructuredSelector", "createSelector"],
    message:
      "Import typed hooks from '~/context/selectors' instead of 'reselect' to ensure proper TypeScript typing.",
  },
  {
    name: "react-i18next",
    importNames: ["useTranslation", "Trans"],
    message:
      "Use the locale hooks from '~/context/Locale' instead of 'react-i18next' to ensure correct injection of the i18n instance.",
  },
  {
    name: "i18next",
    importNames: ["default", "t", "i18n"],
    message:
      "The app no longer initialises the i18next global singleton. Import the app instance from '~/i18n/instance' (or the hooks from '~/context/Locale').",
  },
];

const RESTRICTED_PATTERNS = [
  ...KEY_RING_PATTERNS,
  LIVE_COMMON_LIB,
  MVVM_ALIAS,
  LIVE_COMMON_FEATURE_FLAGS,
  LIVE_COMMON_CURRENCY_ACCESSORS,
  ACCOUNT_DATA_SOURCES,
];

export default defineConfig({
  env: { browser: true, es6: true, node: true },
  globals: { __DEV__: "readonly", __REDUX_DEVTOOLS_EXTENSION__: "readonly" },
  categories: { correctness: "error", suspicious: "warn", pedantic: "off" },
  plugins: ["eslint", "import", "oxc", "unicorn", "typescript", "react", "jest", "jsx-a11y"],
  jsPlugins: [SUFFIX_IMPORTS_PLUGIN, ...coinFamilies.jsPlugins, ...legacyUi.jsPlugins],
  ignorePatterns: [
    "*.min.js",
    "node_modules",
    "src/locales",
    "generated",
    "scripts",
    "e2e/bridge",
    "index.d.ts",
  ],
  rules: {
    "eslint/no-unused-vars": "warn",
    "eslint/no-empty-pattern": "warn",
    "eslint/no-constant-binary-expression": "warn",
    "eslint/no-shadow": "off",
    "eslint/no-unused-expressions": "warn",
    "react/globals": "warn",
    "react/immutability": "warn",
    "react/preserve-manual-memoization": "warn",
    "react/purity": "warn",
    "react/refs": "warn",
    "react/set-state-in-effect": "warn",
    "react/set-state-in-render": "warn",
    "react/static-components": "warn",
    "react/use-memo": "warn",
    "import/namespace": "warn",
    "eslint/no-unsafe-optional-chaining": "off",
    "eslint/no-useless-rename": "warn",
    "eslint/no-console": ["error", { allow: ["warn", "error"] }],
    "eslint/no-restricted-imports": [
      "error",
      { paths: [...RESTRICTED_PATHS, ...APP_INSTANCE_PATHS], patterns: RESTRICTED_PATTERNS },
    ],
    "eslint/no-restricted-properties": ["error", NAVIGATOR_CLIPBOARD],
    "import/no-duplicates": "error",
    "suffix-imports/no-platform-suffix": "error",
    ...coinFamilies.rules,
    ...legacyUi.rules,
    "import/no-named-as-default": "off",
    "typescript/no-explicit-any": "error",
    "typescript/no-non-null-assertion": "off",
    "typescript/no-deprecated": "error",
    "react/no-did-mount-set-state": "warn",
    "react/jsx-key": "warn",
    "react/display-name": "off",
    "react-hooks/rules-of-hooks": "error",
    "react-hooks/exhaustive-deps": [
      "error",
      { additionalHooks: "(useInViewContext|useAnimatedStyle|useDerivedValue|useAnimatedProps)" },
    ],
    "unicorn/no-useless-fallback-in-spread": "off",
    "unicorn/no-useless-spread": "off",
    "unicorn/no-new-array": "off",
    "unicorn/no-array-reverse": "off",
    "unicorn/no-array-sort": "off",
    "jest/no-conditional-expect": "warn",
    "jest/expect-expect": "warn",
    "jest/require-to-throw-message": "warn",
    "jest/valid-title": "warn",
    "jest/no-disabled-tests": "warn",
    "oxc/const-comparisons": "warn",
    "jsx-a11y/no-autofocus": "off",
    "jsx-a11y/prefer-tag-over-role": "off",
    "jsx-a11y/anchor-is-valid": ["error", { components: [] }],
  },
  overrides: [
    {
      files: KEY_RING_PERSISTENCE_FILES,
      rules: {
        "eslint/no-restricted-imports": [
          "error",
          {
            paths: [
              ...BASE_RESTRICTED_PATHS,
              ...KEY_RING_SECRET_PATHS,
              ...KEY_RING_FLOW_PATHS,
              ...APP_INSTANCE_PATHS,
            ],
            patterns: RESTRICTED_PATTERNS,
          },
        ],
      },
    },
    {
      files: ["**/*.test.{ts,tsx}", "**/__tests__/**", "e2e/**/*.{ts,tsx}"],
      env: { jest: true },
      plugins: ["jest"],
      rules: { "typescript/no-explicit-any": "warn" },
    },
    {
      files: [
        "src/**/*.test.{ts,tsx}",
        "src/screens/Settings/Debug/**/*",
        "src/screens/FeatureFlagsSettings/**/*",
        "src/components/AnalyticsConsole/**/*",
        "src/screens/Settings/Experimental/**/*",
        "src/components/PerformanceConsole/**/*",
        "src/components/CustomImage/TestImage.tsx",
        "**/*Mock*",
        "__tests__/**/*",
      ],
      rules: {
        "eslint/no-console": "off",
        "eslint/no-restricted-imports": [
          "error",
          { paths: RESTRICTED_PATHS, patterns: RESTRICTED_PATTERNS },
        ],
      },
    },
    {
      files: ["**/jest.config.js", "**/jest-setup.js", "**/e2e/**"],
      env: { jest: true },
      rules: { "typescript/no-var-requires": "off" },
    },
    {
      files: ["src/mvvm/features/WalletSync/hooks/useFollowInstructionDrawer.ts"],
      rules: { "react-hooks/exhaustive-deps": "off" },
    },
    {
      files: ACCOUNT_DATA_SETUP_FILES,
      rules: {
        "eslint/no-restricted-imports": [
          "error",
          { paths: [BIGNUMBER_NAMED_IMPORT, ...KEY_RING_PATHS], patterns: KEY_RING_PATTERNS },
        ],
      },
    },
    {
      files: ["**/*.test.*", "**/__tests__/**", "**/__integrations__/**", "**/__mocks__/**"],
      rules: {
        "coin-families/no-coin-specific-import": "off",
        "coin-families/no-family-branch": "off",
        "coin-families/no-currency-id-branch": "off",
      },
    },
  ],
});
