const { createSharedJestConfig } = require("@support/jest/shared");

module.exports = createSharedJestConfig({ rootDir: __dirname }, { esm: true });
