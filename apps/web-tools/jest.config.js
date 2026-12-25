const { withEsmDeps } = require("@support/jest/shared");

const config = {
  testEnvironment: "jsdom",
  moduleFileExtensions: [
    "web.tsx",
    "web.ts",
    "ts",
    "tsx",
    "js",
    "mjs",
    "cjs",
    "jsx",
    "json",
    "node",
  ],
  testPathIgnorePatterns: ["node_modules/", "dist/"],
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
  reporters: [
    "default",
    ["jest-sonar", { outputName: "sonar-executionTests-report.xml", reportedFilePath: "absolute" }],
    ...(process.env.CI ? ["github-actions"] : []),
    "@ledgerhq/test-quarantine/jest",
  ],
  setupFilesAfterEnv: ["<rootDir>/jest-setup.js", "@ledgerhq/test-quarantine/jest-retries"],
};

module.exports = withEsmDeps(config, {
  extraDeps: ["@ledgerhq\\+lumen-", "@ledgerhq\\+crypto-icons"],
});
