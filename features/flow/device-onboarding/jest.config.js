const path = require("path");
const { createFlowJestConfig, nativeModuleNameMapper } = require("@support/jest/features-flow");

const testMock = file => path.resolve(__dirname, "src/__tests__/mocks", file);

module.exports = createFlowJestConfig({
  nativeOverrides: {
    moduleNameMapper: {
      ...nativeModuleNameMapper,
      "^react-native$": testMock("reactNative.native.cjs"),
      // The device animation: no native Lottie module in a node env.
      "^@shared/lottie/native$": testMock("lottie.native.tsx"),
      "^react-native-config$": testMock("reactNativeConfig.ts"),
      // The animations are zip archives: no JS to parse.
      "\\.lottie$": require.resolve("@support/jest/shared/mocks/file-stub"),
    },
  },
});
