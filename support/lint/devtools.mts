import { defineConfig } from "oxlint";
import base from "./base.mts";
import { BIGNUMBER_NAMED_IMPORT, CHALK, GLOB } from "./restricted-imports.mts";

export default defineConfig({
  extends: [base],
  rules: {
    // devtools is the only layer on the automatic JSX runtime: 104 of its 109 JSX files carry no
    // React import. Everywhere else the rule stays on, because those layers still need one.
    "react/react-in-jsx-scope": "off",
    // devtools is the one layer already enforcing the platform-suffix rule; keep it fatal here.
    "suffix-imports/no-platform-suffix": "error",
    // Devtools talk to the developer through the console; that is the product, not a slip.
    "eslint/no-console": "off",
    "redux-slices/selectors-in-slice": "off",
    // devtools is an edge: its tools show and generate account descriptors.
    "eslint/no-restricted-imports": ["error", { paths: [CHALK, GLOB, BIGNUMBER_NAMED_IMPORT] }],
  },
  overrides: [
    {
      // jsx-a11y encodes DOM and ARIA semantics. On React Native `role` is an ordinary prop with
      // its own vocabulary, and components define their own `role` too, so the rule misfires.
      // devtools never ran jsx-a11y before this preset; the layers that did keep it on.
      files: ["**/*.native.*"],
      rules: { "jsx-a11y/aria-role": "off" },
    },
  ],
});
