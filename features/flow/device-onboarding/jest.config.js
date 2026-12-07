const path = require("path");
const {
  createFlowJestConfig,
  nativeModuleNameMapper,
  webModuleNameMapper,
} = require("@support/jest/features-flow");

const testMock = file => path.resolve(__dirname, "src/__tests__/mocks", file);

module.exports = createFlowJestConfig({
  webOverrides: {
    moduleNameMapper: {
      ...webModuleNameMapper,
      // The device animation: no canvas in jsdom.
      "^@shared/lottie/web$": testMock("lottie.web.tsx"),
      // The animations are asset URLs on the web, so the stub stands in for them.
      "\\.lottie$": require.resolve("@support/jest/shared/mocks/file-stub"),
    },
  },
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
