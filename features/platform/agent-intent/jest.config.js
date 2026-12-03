const { createSharedJestConfig } = require("@support/jest/shared");
const { createFlowNativeJestConfig } = require("@support/jest/features-flow");

const { coverageDirectory, coverageReporters, reporters, ...nodeProject } = createSharedJestConfig({
  rootDir: __dirname,
});
const nativeConfig = createFlowNativeJestConfig();

module.exports = {
  ...nativeConfig,
  projects: [{ ...nodeProject, displayName: "node" }, ...nativeConfig.projects],
};
