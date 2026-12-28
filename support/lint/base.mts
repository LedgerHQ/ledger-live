import { defineConfig } from "oxlint";
import {
  DERIVATION_MIRROR_PLUGIN,
  REDUX_SLICES_PLUGIN,
  SUFFIX_IMPORTS_PLUGIN,
} from "./plugins.mts";
import {
  ACCOUNT_DESCRIPTOR,
  ACCOUNT_DESCRIPTOR_EDGES,
  BIGNUMBER_NAMED_IMPORT,
  CHALK,
  DERIVATION_MODE,
  GLOB,
} from "./restricted-imports.mts";
import { sliceSelectorsWaivers } from "./src/redux-slices.js";

const LAYER_ROOT = /^(?:domain|features\/platform|shared)\//;

// Globs below the layer root, as overrides anchor there. features-flow sets its own restricted
// list, so it writes the override of its edges itself.
const DESCRIPTOR_EDGES = ACCOUNT_DESCRIPTOR_EDGES.flatMap(pkg => {
  if (pkg.startsWith("features/flow/")) return [];
  const below = pkg.replace(LAYER_ROOT, "");
  if (below === pkg) throw new Error(`${pkg} is not in a layer restricted by base`);
  return [`${below}/**`];
});

// The other presets inherit this override, where its globs (entity/..., api/...) match no package.
const SLICE_SELECTORS_WAIVERS: string[] = [
  "domain/api/account-data",
  "domain/entity/account-balance",
  "domain/entity/account-balance-history",
  "domain/entity/account-operation",
  "domain/entity/account-receive",
  "domain/entity/client-identity",
  "domain/entity/contact",
  "domain/entity/currency-fiat",
];

// The root of the lint preset chain. Every other preset in this package extends it, so the baseline
// is written once and a layer preset only records where it differs. A layer that does not differ
// (domain/) uses it as is.
//
// Most of what follows is *demotions*. oxlint's `correctness` category is an error by default and
// contains the React Compiler rules, which this codebase treats as advice rather than as a build
// break. Every layer that lints today had already reached that conclusion on its own; collecting
// the decisions here is what lets a previously-unlinted layer switch lint on without going red.
//
// `jsPlugins` is an absolute path resolved in `plugins.mts`, so a consumer at any depth inherits a
// working path and never names the plugin itself.
export default defineConfig({
  env: { browser: true, es6: true, node: true },
  plugins: ["eslint", "import", "oxc", "unicorn", "typescript", "react", "jest", "jsx-a11y"],
  jsPlugins: [SUFFIX_IMPORTS_PLUGIN, REDUX_SLICES_PLUGIN, DERIVATION_MIRROR_PLUGIN],
  categories: { correctness: "error", suspicious: "warn", pedantic: "off" },
  rules: {
    // Named by four or more layers today, at the value the majority chose. `no-explicit-any` is
    // the floor: the layers that want it fatal raise it themselves.
    "eslint/no-console": ["error", { allow: ["warn", "error"] }],
    "eslint/no-empty-pattern": "warn",
    "eslint/no-unused-vars": "warn",
    "eslint/no-restricted-imports": [
      "error",
      { paths: [CHALK, GLOB, BIGNUMBER_NAMED_IMPORT, ...ACCOUNT_DESCRIPTOR] },
    ],
    "eslint/no-restricted-properties": ["error", DERIVATION_MODE],
    "import/no-duplicates": "error",
    "import/no-named-as-default": "off",
    "typescript/no-deprecated": "error",
    "typescript/no-explicit-any": "warn",

    // React Compiler rules. They ship in `correctness`, they fire in the hundreds across the repo,
    // and no layer enforces them; every React-bearing config demotes the ones it has met.
    "react/globals": "warn",
    "react/immutability": "warn",
    "react/jsx-key": "warn",
    "react/no-did-mount-set-state": "warn",
    "react/preserve-manual-memoization": "warn",
    "react/purity": "warn",
    "react/refs": "warn",
    "react/set-state-in-effect": "warn",
    "react/set-state-in-render": "warn",
    "react/static-components": "warn",
    "react/use-memo": "warn",
    "react/display-name": "off",
    "react-hooks/rules-of-hooks": "error",
    "react-hooks/exhaustive-deps": "warn",

    // Advisory test-style rules. Without these the previously-unlinted layers go red on test
    // style alone: `jest/require-to-throw-message` is 129 errors in domain/ by itself.
    "jest/expect-expect": "warn",
    "jest/no-conditional-expect": "warn",
    "jest/no-disabled-tests": "warn",
    "jest/require-to-throw-message": "warn",
    "jest/valid-title": "warn",

    // jsx-a11y assumes the DOM. This one misfires on React Native.
    "jsx-a11y/no-autofocus": "off",

    // Named by three or more of the layers that have not migrated yet, at the value they agree on.
    // Promoted here so their presets come out empty rather than repeating these lines.
    // `typescript/consistent-type-assertions` is deliberately not among them: the seven configs
    // that set it agree on the value, but none of the migrated layers ever had it and adopting it
    // here is 1485 new warnings. That is a policy call, not a consolidation, so it stays in the
    // leaves that already made it.
    "jest/no-standalone-expect": "warn",
    "jest/valid-describe-callback": "warn",
    "jest/valid-expect": "warn",
    "typescript/no-empty-function": "off",
    "typescript/no-namespace": ["error", { allowDeclarations: true }],

    // Demoted or disabled identically by every config that names them.
    "eslint/no-constant-binary-expression": "warn",
    "eslint/no-unused-expressions": "warn",
    "eslint/no-useless-rename": "warn",
    "import/namespace": "warn",
    "oxc/const-comparisons": "warn",
    "typescript/no-non-null-assertion": "off",
    "unicorn/no-array-sort": "off",

    // Some configs turned these off, others ran them at the value below. A preset never weakens
    // what a package had, so they stay at the strongest value any of them had.
    "jsx-a11y/anchor-is-valid": ["error", { components: [] }],
    "unicorn/no-array-reverse": "warn",
    "unicorn/no-new-array": "warn",
    "unicorn/no-useless-fallback-in-spread": "warn",
    "unicorn/no-useless-spread": "warn",

    // Declared so any layer can flip it on without naming a plugin path. The devtools,
    // features-flow, features-platform and shared presets enforce it.
    "suffix-imports/no-platform-suffix": "off",

    "redux-slices/selectors-in-slice": "error",

    // Fires on the two copies of the derivation tables only, so libs/ inherits it as an error.
    "derivation-mirror/in-step": "error",
  },
  overrides: [
    sliceSelectorsWaivers(SLICE_SELECTORS_WAIVERS),
    {
      // Inherited by every preset: the glob of an edge also matches a same-named package elsewhere.
      files: DESCRIPTOR_EDGES,
      rules: {
        "eslint/no-restricted-imports": ["error", { paths: [CHALK, GLOB, BIGNUMBER_NAMED_IMPORT] }],
      },
    },
    {
      files: ["**/*.test.{ts,tsx}", "**/__tests__/**"],
      env: { jest: true },
      plugins: ["jest"],
      rules: {
        "typescript/no-explicit-any": "warn",
      },
    },
  ],
});
