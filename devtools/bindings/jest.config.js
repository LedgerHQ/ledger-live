const web = {
  displayName: "web",
  testEnvironment: "jsdom",
  roots: ["<rootDir>/src"],
  setupFilesAfterEnv: ["<rootDir>/jest.setup.js", "@ledgerhq/test-quarantine/jest-retries"],
  testMatch: ["**/*.test.ts?(x)"],
  // These tests run the real feature hooks, and a feature package may ship a module with no
  // suffix-less file at all. This project is jsdom, so it falls back to the `.web` variant; the
  // plain extensions stay first, so every module that has one resolves exactly as before.
  moduleFileExtensions: ["tsx", "ts", "js", "jsx", "json", "node", "web.tsx", "web.ts"],
  transform: {
    "^.+\\.(t|j)sx?$": [
      "@swc/jest",
      {
        jsc: {
          target: "esnext",
          parser: { syntax: "typescript", tsx: true },
          transform: { react: { runtime: "automatic" } },
        },
      },
    ],
  },
  // The key ring barrel loads the device crypto, whose @noble packages ship as ESM only.
  transformIgnorePatterns: ["node_modules/.pnpm/(?!(@noble\\+))"],
};

module.exports = {
  projects: [
    web,
    {
      ...web,
      // The mobile app resolves `.native` variants first, and the lazy contract must hold there too.
      displayName: "native-resolution",
      testMatch: ["**/lazyContract.test.ts"],
      moduleFileExtensions: ["native.tsx", "native.ts", "tsx", "ts", "js", "jsx", "json", "node"],
      moduleNameMapper: {
        "^react-native-keychain$": "<rootDir>/jest/react-native-keychain.stub.js",
        "^expo-clipboard$": "<rootDir>/jest/expo-clipboard.stub.js",
      },
    },
  ],
  coverageReporters: ["json", ["lcov", { file: "lcov.info", projectRoot: "../../" }], "text"],
  reporters: [
    "default",
    ["jest-sonar", { outputName: "sonar-executionTests-report.xml", reportedFilePath: "absolute" }],
    "@ledgerhq/test-quarantine/jest",
  ],
};
