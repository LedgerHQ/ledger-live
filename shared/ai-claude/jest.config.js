module.exports = require("@support/jest/shared").createSharedJestConfig({
  rootDir: __dirname,
  collectCoverageFrom: ["src/**/*.ts", "!src/**/*.test.ts", "!src/**/*.mock.ts"],
  coverageThreshold: {
    global: { branches: 100, functions: 100, lines: 100, statements: 100 },
  },
});
