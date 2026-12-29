const reanimatedResolver = require("react-native-reanimated/jest/resolver");

const appResolver = (path, options) => {
  // Call the defaultResolver, so we leverage its cache, error handling, etc.
  //
  // @features/flow-* packages rely on package.json conditional exports
  // ("react-native" / "default"). Those are handled via
  // testEnvironmentOptions.customExportConditions in jest.config.js — do not
  // strip exports for flow packages here.
  return options.defaultResolver(path, {
    ...options,
    // Use packageFilter to process parsed `package.json` before the resolution (see https://www.npmjs.com/package/resolve#resolveid-opts-cb)
    packageFilter: pkg => {
      const pkgNamesToTarget = new Set([
        "rpc-websockets",
        "@solana/codecs",
        "@solana/codecs-core",
        "@solana/errors",
        "@solana/codecs-data-structures",
        "@solana/codecs-numbers",
        "@solana/codecs-strings",
        "@solana/options",
        "@aptos-labs/aptos-client",
      ]);

      if (pkgNamesToTarget.has(pkg.name)) {
        delete pkg["exports"];
        delete pkg["module"];
      }

      return pkg;
    },
  });
};

module.exports = (path, options) =>
  reanimatedResolver(path, {
    ...options,
    defaultResolver: (request, nextOptions) =>
      appResolver(request, { ...nextOptions, defaultResolver: options.defaultResolver }),
  });
