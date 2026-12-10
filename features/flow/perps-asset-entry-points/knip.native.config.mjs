import { createDualPlatformKnipConfig } from "../../../knip.config.base.mjs";

export default createDualPlatformKnipConfig({
  packagePath: "features/flow/perps-asset-entry-points",
  platform: "native",
  entry: [],
  additionalProjectExcludes: ["src/index.ts"],
});
