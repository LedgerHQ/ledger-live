const path = require("path");
const {
  createFlowJestConfig,
  nativeModuleNameMapper,
  nativeSetupFilesAfterEnv,
  webModuleNameMapper,
} = require("@support/jest/features-flow");

const testFile = file => path.resolve(__dirname, "src/__tests__", file);

module.exports = createFlowJestConfig({
  webOverrides: {
    moduleNameMapper: {
      ...webModuleNameMapper,
      // The device-action animation: Lottie ships as ESM.
      "^@shared/lottie/web$": testFile("mocks/lottie.web.tsx"),
    },
  },
  nativeOverrides: {
    moduleNameMapper: {
      ...nativeModuleNameMapper,
      // The device-action animation: no native Lottie module in a node env.
      "^@shared/lottie/native$": testFile("mocks/lottie.native.tsx"),
      "^react-native-config$": testFile("mocks/reactNativeConfig.ts"),
      "^react-native-gesture-handler$": testFile("mocks/gestureHandler.native.ts"),
    },
    setupFilesAfterEnv: [...nativeSetupFilesAfterEnv, testFile("setup.native.ts")],
  },
});
