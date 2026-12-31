import { fileURLToPath } from "node:url";

/** Absolute path of the `suffix-imports` oxlint JS plugin, for a config's `jsPlugins`. */
export const SUFFIX_IMPORTS_PLUGIN = fileURLToPath(
  new URL("./src/suffix-imports.js", import.meta.url),
);

/** Absolute path of the `branded-strings` oxlint JS plugin, for a config's `jsPlugins`. */
export const BRANDED_STRINGS_PLUGIN = fileURLToPath(
  new URL("./src/branded-strings.js", import.meta.url),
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

/** Absolute path of the `restricted-syntax` oxlint JS plugin, for a config's `jsPlugins`. */
export const RESTRICTED_SYNTAX_PLUGIN = fileURLToPath(
  new URL("./src/restricted-syntax.mts", import.meta.url),
);

/** Absolute path of the `i18next` oxlint JS plugin, for a config's `jsPlugins`. */
export const I18NEXT_PLUGIN = fileURLToPath(new URL("./src/i18next.mts", import.meta.url));
