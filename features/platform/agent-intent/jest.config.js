module.exports = require("@support/jest/shared").createSharedJestConfig(
  { rootDir: __dirname },
  { esm: true, extraEsmDeps: ["@ledgerhq\\+agent-intent-sdk"] },
);
