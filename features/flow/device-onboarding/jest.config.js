const path = require("path");
const { createFlowJestConfig, nativeModuleNameMapper } = require("@support/jest/features-flow");

const testMock = file => path.resolve(__dirname, "src/__tests__/mocks", file);

module.exports = createFlowJestConfig({
  nativeOverrides: {
    moduleNameMapper: {
      ...nativeModuleNameMapper,
      "^react-native$": testMock("reactNative.native.cjs"),
    },
  },
});
