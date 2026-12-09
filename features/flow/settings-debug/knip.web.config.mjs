import { createDualPlatformKnipConfig } from "../../../knip.config.base.mjs";

export default createDualPlatformKnipConfig({
  packagePath: "features/flow/settings-debug",
  platform: "web",
  entry: [],
  additionalIgnoreDependencies: ["lodash"],
});
