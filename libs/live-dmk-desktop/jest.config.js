module.exports = {
  transform: {
    "^.+\\.(t|j)sx?$": [
      "@swc/jest",
      {
        jsc: {
          target: "esnext",
        },
      },
    ],
  },
  testEnvironment: "jsdom",
  transformIgnorePatterns: ["node_modules[\\\\/]\\.pnpm[\\\\/](?!(@noble\\+))"],
  testPathIgnorePatterns: ["lib/", "lib-es/"],
  setupFilesAfterEnv: ["<rootDir>/tests.setup.ts", "@ledgerhq/test-quarantine/jest-retries"],
  moduleNameMapper: {
    "^@ledgerhq/device-transport-kit-web-hid$":
      "<rootDir>/tests/__mocks__/device-transport-kit-web-hid.ts",
    "^@ledgerhq/device-transport-kit-mockserver$":
      "<rootDir>/tests/__mocks__/device-transport-kit-mockserver.ts",
  },
  coverageReporters: ["json", ["lcov", { file: "lcov.info", projectRoot: "../../" }], "text"],
  reporters: [
    "default",
    ...(process.env.CI ? ["github-actions"] : []),
    ["jest-sonar", { outputName: "sonar-executionTests-report.xml", reportedFilePath: "absolute" }],
    "@ledgerhq/test-quarantine/jest",
  ],
};
