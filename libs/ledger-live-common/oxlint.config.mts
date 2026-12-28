import { defineConfig } from "oxlint";
import { BRANDED_STRINGS_PLUGIN } from "@support/lint/plugins";
import {
  BIGNUMBER_NAMED_IMPORT,
  CHALK,
  GLOB,
  COIN_MODULE_CREATE_API,
  LIVE_COMMON_CURRENCY_ACCESSORS,
  LIVE_COMMON_LIB,
  LODASH,
  WALLET_FRAMEWORK_CURRENCY_TYPES,
} from "@support/lint/restricted-imports";

const DISCOVERY_IMPORTS = {
  group: ["**/discovery/**"],
  message:
    "account-data/discovery is transitional: only the apps' account-data-setup and the polkadot derivation import it.",
};

const LEGACY_ACCOUNT_HINTS = {
  group: ["**/legacyAccountHints"],
  message:
    "legacyAccountHints is a temporary Account transition: only deriveOnSession and placeholderAccount import it.",
};

const BASE_RESTRICTED_IMPORTS = {
  paths: [LODASH, CHALK, GLOB, BIGNUMBER_NAMED_IMPORT, ...WALLET_FRAMEWORK_CURRENCY_TYPES],
  patterns: [LIVE_COMMON_LIB, LIVE_COMMON_CURRENCY_ACCESSORS, COIN_MODULE_CREATE_API],
};

const DISCOVERY_LOCKS = [DISCOVERY_IMPORTS, LEGACY_ACCOUNT_HINTS];

export default defineConfig({
  env: { browser: true, es6: true, node: true },
  globals: { Atomics: "readonly", SharedArrayBuffer: "readonly" },
  settings: { react: { version: "19.0.0" } },
  categories: { correctness: "error", suspicious: "warn", pedantic: "off" },
  plugins: ["eslint", "import", "oxc", "unicorn", "typescript", "react", "jest", "jsx-a11y"],
  jsPlugins: [BRANDED_STRINGS_PLUGIN],
  ignorePatterns: ["*.min.js", "src/families/*/types.js", "src/load/tokens/**"],
  rules: {
    "branded-strings/no-plain-id": "error",
    "eslint/no-unused-vars": "warn",
    "eslint/no-empty-pattern": "warn",
    "eslint/no-constant-binary-expression": "warn",
    "eslint/no-unused-expressions": "warn",
    "eslint/no-console": ["error", { allow: ["warn", "error"] }],
    "eslint/no-restricted-imports": [
      "error",
      {
        ...BASE_RESTRICTED_IMPORTS,
        patterns: [...BASE_RESTRICTED_IMPORTS.patterns, ...DISCOVERY_LOCKS],
      },
    ],
    "import/no-duplicates": "error",
    "import/no-named-as-default": "off",
    "react/no-did-mount-set-state": "warn",
    "react/display-name": "off",
    "react/jsx-key": "warn",
    "react/globals": "warn",
    "react/immutability": "warn",
    "react/preserve-manual-memoization": "warn",
    "react/purity": "warn",
    "react/refs": "warn",
    "react/set-state-in-effect": "warn",
    "react-hooks/rules-of-hooks": "error",
    "react-hooks/exhaustive-deps": "warn",
    "unicorn/no-useless-fallback-in-spread": "off",
    "unicorn/no-useless-spread": "off",
    "unicorn/no-new-array": "off",
    "unicorn/no-array-sort": "off",
    "unicorn/no-array-reverse": "off",
    "jest/no-conditional-expect": "warn",
    "jest/prefer-snapshot-hint": "warn",
    "jest/valid-expect-in-promise": "warn",
    "jest/expect-expect": "warn",
    "jest/require-to-throw-message": "warn",
    "jest/valid-title": "warn",
    "jest/no-disabled-tests": "warn",
    "jest/no-export": "off",
    "jest/valid-describe-callback": "warn",
    "jest/no-standalone-expect": "warn",
    "oxc/only-used-in-recursion": "off",
    "typescript/no-explicit-any": "warn",
    "typescript/no-namespace": ["error", { allowDeclarations: true }],
    "typescript/no-empty-function": "off",
    "typescript/no-deprecated": "error",
    "typescript/consistent-type-assertions": ["warn", { assertionStyle: "never" }],
    "jsx-a11y/no-autofocus": "off",
    "jsx-a11y/prefer-tag-over-role": "off",
    "jsx-a11y/anchor-is-valid": ["error", { components: [] }],
  },
  overrides: [
    {
      // The A4 client names its own account keys "accountId".
      files: [
        "**/*.test.{ts,tsx}",
        "**/__tests__/**",
        "**/*mock*/**",
        "src/bridge/generic-coin-framework/a4/**",
      ],
      rules: { "branded-strings/no-plain-id": "off" },
    },
    {
      files: ["**/*.test.{ts,tsx}", "**/__tests__/**"],
      env: { jest: true },
      plugins: ["jest"],
      rules: {
        "typescript/no-explicit-any": "warn",
        "eslint/no-console": "off",
        "eslint/no-restricted-imports": [
          "error",
          { paths: [CHALK, GLOB, BIGNUMBER_NAMED_IMPORT], patterns: DISCOVERY_LOCKS },
        ],
      },
    },
    {
      files: [
        "src/families/*/coinModuleApi.ts",
        "src/families/evm/getTokenAllowance.ts",
        "src/families/tezos/bridge/api.ts",
        "src/families/canton/bridge/mock.ts",
      ],
      rules: {
        "eslint/no-restricted-imports": [
          "error",
          { paths: [CHALK, GLOB, BIGNUMBER_NAMED_IMPORT], patterns: DISCOVERY_LOCKS },
        ],
      },
    },
    {
      files: ["src/families/polkadot/deriveAccountDescriptor.{ts,test.ts}"],
      rules: {
        "eslint/no-restricted-imports": [
          "error",
          {
            ...BASE_RESTRICTED_IMPORTS,
            patterns: [...BASE_RESTRICTED_IMPORTS.patterns, LEGACY_ACCOUNT_HINTS],
          },
        ],
      },
    },
    {
      files: [
        "src/account-data/discovery/deriveOnSession.{ts,test.ts}",
        "src/account-data/full-sync/placeholderAccount.{ts,test.ts}",
      ],
      rules: { "eslint/no-restricted-imports": ["error", BASE_RESTRICTED_IMPORTS] },
    },
  ],
});
