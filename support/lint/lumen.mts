import { fileURLToPath } from "node:url";
import { configs } from "@ledgerhq/lumen-lint-plugin/oxlint";
import type { DummyRuleMap, OxlintConfig, OxlintOverride } from "oxlint";

type NoRestrictedImportsEntry = Extract<DummyRuleMap["no-restricted-imports"], unknown[]>;
type RestrictedImports = Extract<NoRestrictedImportsEntry[number], { paths?: unknown }>;

export type LumenWebLintOptions = {
  /** Tailwind CSS entry point the classes are checked against. */
  entryPoint: URL;
  /**
   * The restricted imports the files already have. Lumen's own `no-restricted-imports` entry
   * would replace them in the override, so its paths are appended to these instead.
   */
  restrictedImports?: RestrictedImports;
};

export type LumenWebLint = Required<Pick<OxlintOverride, "jsPlugins" | "rules">> &
  Required<Pick<OxlintConfig, "settings">>;

/**
 * The `jsPlugins`, `rules` and `settings` that turn the Lumen web rules on. `jsPlugins` and
 * `rules` go in an override on the files written with Lumen; `settings` goes at the top of the
 * config, since oxlint overrides do not take settings.
 */
export function lumenWebLint(options: LumenWebLintOptions): LumenWebLint {
  const { jsPlugins = [], rules = {} } = configs.react.recommended;
  return {
    jsPlugins,
    rules: {
      ...rules,
      ...restrictedImportsRule(rules, options.restrictedImports),
      // `dark` is the Lumen color-scheme class toggled on <html> by ThemeProvider, not a utility.
      "better-tailwindcss/no-unknown-classes": ["error", { ignore: ["^dark$"] }],
    },
    settings: {
      // better-tailwindcss resolves `tailwindcss` from `cwd`, which is wherever oxlint runs
      // unless set.
      "better-tailwindcss": {
        cwd: fileURLToPath(new URL(".", options.entryPoint)),
        entryPoint: fileURLToPath(options.entryPoint),
      },
    },
  };
}

function restrictedImportsRule(
  lumenRules: DummyRuleMap,
  restrictedImports: RestrictedImports | undefined,
): DummyRuleMap {
  if (!restrictedImports) return {};
  const [, lumenOptions] = lumenRules["no-restricted-imports"] as [string, RestrictedImports];
  return {
    "no-restricted-imports": [
      "error",
      {
        ...restrictedImports,
        paths: [...(restrictedImports.paths ?? []), ...(lumenOptions.paths ?? [])],
      },
    ],
  };
}
