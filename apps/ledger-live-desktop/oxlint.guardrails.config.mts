import { defineConfig } from "oxlint";
import { RESTRICTED_SYNTAX_PLUGIN } from "@support/lint/plugins";

// Run apart from the main lint, so its suppressions file and `eslint-disable` comments do not apply.

const shellOpenExternalRestrictions = [
  {
    selector: "CallExpression[callee.object.name='shell'][callee.property.name='openExternal']",
    message:
      "Do not use shell.openExternal() directly. In renderer code, use openURL() from '~/renderer/linking' instead to prevent RCE vulnerabilities. In main-process code, validate the URL with isUrlSafe before calling shell.openExternal. See: https://www.electronjs.org/docs/latest/tutorial/security#15-do-not-use-openexternal-with-untrusted-content",
  },
  {
    selector: "MemberExpression[object.name='shell'][property.name='openExternal']",
    message:
      "Do not use shell.openExternal directly. In renderer code, use openURL() from '~/renderer/linking'. In main-process code, validate the URL with isUrlSafe before calling shell.openExternal.",
  },
];

const sendRestrictions = [
  {
    selector: "BinaryExpression[operator=/^[=!]==?$/] MemberExpression[property.name='family']",
    message:
      "Send must not branch on `.family`. Move family-specific behavior behind the send flow/families contract.",
  },
  {
    selector:
      "CallExpression[callee.property.name='includes'] MemberExpression[property.name='family']",
    message:
      "Send must not check `.family` with includes(). Move family-specific behavior behind the send flow/families contract.",
  },
  {
    selector:
      "SwitchStatement[discriminant.property.name='family'], SwitchStatement[discriminant.expression.property.name='family']",
    message:
      "Send must not switch on `.family`. Move family-specific behavior behind the send flow/families contract.",
  },
];

const sendImportRestrictions = [
  {
    group: ["@ledgerhq/coin-*", "@ledgerhq/coin-*/**"],
    message:
      "Send must not import coin modules. Move family-specific behavior behind the send flow/families contract.",
  },
];

export default defineConfig({
  categories: { correctness: "off" },
  plugins: ["eslint"],
  jsPlugins: [RESTRICTED_SYNTAX_PLUGIN],
  options: { respectEslintDisableDirectives: false },
  overrides: [
    {
      files: ["src/**/*.ts", "src/**/*.tsx"],
      excludeFiles: [
        "src/renderer/linking.ts",
        "src/main/openURL.ts",
        "src/renderer/components/LinkingProviderWrapper.tsx",
      ],
      rules: {
        "restricted-syntax/no-restricted-syntax": ["error", ...shellOpenExternalRestrictions],
      },
    },
    {
      files: ["src/mvvm/features/Send/**/*.ts", "src/mvvm/features/Send/**/*.tsx"],
      rules: {
        "eslint/no-restricted-imports": ["error", { patterns: sendImportRestrictions }],
        "restricted-syntax/no-restricted-syntax": [
          "error",
          ...shellOpenExternalRestrictions,
          ...sendRestrictions,
        ],
      },
    },
  ],
});
