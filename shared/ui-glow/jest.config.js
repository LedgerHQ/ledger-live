const path = require("path");
const { createSharedUiJestConfig, nativeModuleNameMapper } = require("@support/jest/shared");

// The preset stubs react-native without codegen; this local stub adds it.
module.exports = createSharedUiJestConfig({
  nativeOverrides: {
    moduleNameMapper: {
      ...nativeModuleNameMapper,
      "^react-native$": path.join(__dirname, "jest/mocks/react-native.js"),
    },
  },
});
