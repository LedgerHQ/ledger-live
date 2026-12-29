const path = require("path");
const { createFlowJestConfig, nativeModuleNameMapper } = require("@support/jest/features-flow");

module.exports = createFlowJestConfig({
  nativeOverrides: {
    moduleNameMapper: {
      ...nativeModuleNameMapper,
      "^react-native-reanimated$": path.resolve(
        __dirname,
        "src/__tests__/mocks/reanimated.native.ts",
      ),
      "^react-native-gesture-handler/ReanimatedSwipeable$": path.resolve(
        __dirname,
        "src/__tests__/mocks/swipeable.native.tsx",
      ),
    },
  },
});
