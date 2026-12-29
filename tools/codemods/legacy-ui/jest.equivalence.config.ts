import { createRequire } from "node:module";

const TRANSFORMED_PACKAGES = [
  "@react-native/polyfills",
  "(jest-)?react-native",
  "@react-native(-community)?",
  "react-native-worklets",
  "react-native-reanimated",
  "@gorhom/bottom-sheet",
  "react-native-safe-area-context",
  "react-native-gesture-handler",
  "@ledgerhq/lumen-.*",
  "@sbaiahmed1/react-native-blur",
  "color(-convert|-name|-string)?",
];

const fromPackage = (specifier: string) => `<rootDir>/node_modules/${specifier}`;

const reanimatedJestResolver = createRequire(import.meta.url).resolve(
  "react-native-reanimated/jest/resolver",
);

export default {
  rootDir: import.meta.dirname,
  preset: "@react-native/jest-preset",
  testMatch: ["<rootDir>/test/equivalence/**/*.test.tsx"],
  transform: {
    "^.+\\.(t|j)sx?$": "babel-jest",
  },
  transformIgnorePatterns: [
    `node_modules/(?!(.pnpm|${TRANSFORMED_PACKAGES.join("|")})/)`,
    "\\.pnp\\.[^\\/]+$",
  ],
  resolver: reanimatedJestResolver,
  moduleDirectories: ["node_modules"],
  modulePaths: ["<rootDir>/node_modules"],
  testEnvironmentOptions: { customExportConditions: ["react-native", "default"] },
  setupFiles: ["react-native-gesture-handler/jestSetup.js"],
  setupFilesAfterEnv: ["<rootDir>/harness/setup.ts"],
  moduleNameMapper: {
    "^@ledgerhq/lumen-ui-rnative$": fromPackage("@ledgerhq/lumen-ui-rnative/src/index.ts"),
    "^@ledgerhq/lumen-ui-rnative/symbols$": fromPackage(
      "@ledgerhq/lumen-ui-rnative/src/lib/Components/symbols/index.ts",
    ),
    "^@ledgerhq/lumen-ui-rnative/styles$": fromPackage(
      "@ledgerhq/lumen-ui-rnative/src/styles/index.ts",
    ),
    "^@ledgerhq/lumen-design-core$": fromPackage("@ledgerhq/lumen-design-core"),
    "^react$": fromPackage("react"),
    "^react/(.*)$": fromPackage("react/$1"),
    "^react-native$": fromPackage("react-native"),
    "^react-native/(setup-env|react-private-interface)$": fromPackage("react-native/src/$1.js"),
    "^react-native/(.*)$": fromPackage("react-native/$1"),
    "^react-native-gesture-handler$": fromPackage("react-native-gesture-handler"),
    "^react-native-gesture-handler/(.*)$": fromPackage("react-native-gesture-handler/$1"),
    "^react-native-reanimated$": fromPackage("react-native-reanimated"),
    "^react-native-svg$": fromPackage("react-native-svg"),
    "^react-native-safe-area-context$": fromPackage("react-native-safe-area-context"),
    "^react-native-safe-area-context/(.*)$": fromPackage("react-native-safe-area-context/$1"),
    "^@gorhom/bottom-sheet$": fromPackage("@gorhom/bottom-sheet"),
    "^@gorhom/bottom-sheet/(.*)$": fromPackage("@gorhom/bottom-sheet/$1"),
    "^styled-components$": fromPackage(
      "styled-components/native/dist/styled-components.native.cjs.js",
    ),
    "^styled-components/native$": fromPackage(
      "styled-components/native/dist/styled-components.native.cjs.js",
    ),
    "^react-native-worklets$": "<rootDir>/__mocks__/react-native-worklets.cjs",
    "^expo-haptics$": "<rootDir>/__mocks__/expo-haptics.cjs",
    "^expo-clipboard$": "<rootDir>/__mocks__/expo-clipboard.cjs",
  },
};
