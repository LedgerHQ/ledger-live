import { fileURLToPath } from "node:url";

/** Absolute path of the `suffix-imports` oxlint JS plugin, for a config's `jsPlugins`. */
export const SUFFIX_IMPORTS_PLUGIN = fileURLToPath(
  new URL("./src/suffix-imports.js", import.meta.url),
);

/** Absolute path of the `redux-slices` oxlint JS plugin, for a config's `jsPlugins`. */
export const REDUX_SLICES_PLUGIN = fileURLToPath(new URL("./src/redux-slices.js", import.meta.url));

/** Absolute path of the `coin-families` oxlint JS plugin, for a config's `jsPlugins`. */
export const COIN_FAMILIES_PLUGIN = fileURLToPath(
  new URL("./src/coin-families.js", import.meta.url),
);

/** Absolute path of the `derivation-mirror` oxlint JS plugin, for a config's `jsPlugins`. */
export const DERIVATION_MIRROR_PLUGIN = fileURLToPath(
  new URL("./src/derivation-mirror.js", import.meta.url),
);

/** Absolute path of the `legacy-ui` oxlint JS plugin, for a config's `jsPlugins`. */
export const LEGACY_UI_PLUGIN = fileURLToPath(new URL("./src/legacy-ui.mts", import.meta.url));

/** Absolute path of the `i18next` oxlint JS plugin, which runs the `no-literal-string` rule of `eslint-plugin-i18next`. */
export const I18N_PLUGIN = fileURLToPath(new URL("./src/i18n.js", import.meta.url));

/** Absolute path of the `ledger-i18n` oxlint JS plugin, which reports wording outside JSX text. */
export const LEDGER_I18N_PLUGIN = fileURLToPath(new URL("./src/ledger-i18n.js", import.meta.url));
