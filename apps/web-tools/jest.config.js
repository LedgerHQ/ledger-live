const { withEsmDeps } = require("@support/jest/shared");

const config = {
  testEnvironment: "jsdom",
  testPathIgnorePatterns: ["node_modules/", "dist/"],
  transform: {
    "^.+\\.mts$": [
      "@swc/jest",
      {
        jsc: {
          target: "esnext",
          parser: { syntax: "typescript" },
        },
      },
    ],
    "^.+\\.(t|j)sx?$": [
      "@swc/jest",
      {
        jsc: {
          target: "esnext",
          parser: { syntax: "typescript", tsx: true },
        },
      },
    ],
  },
  collectCoverageFrom: [
    "src/pages/logsviewer-apdus/**/*.{ts,tsx}",
    "scripts/apdu-registry/**/*.mts",
    "!**/*.test.*",
    "!**/fixtures/**",
    "!**/__integrations__/**",
    "!**/apduRegistry.gen.ts",
  ],
  coverageThreshold: {
    global: { branches: 100, functions: 100, lines: 100, statements: 100 },
  },
  reporters: [
    "default",
    ["jest-sonar", { outputName: "sonar-executionTests-report.xml", reportedFilePath: "absolute" }],
    ...(process.env.CI ? ["github-actions"] : []),
    "@ledgerhq/test-quarantine/jest",
  ],
  setupFilesAfterEnv: ["<rootDir>/jest-setup.js", "@ledgerhq/test-quarantine/jest-retries"],
};

module.exports = withEsmDeps(config);
