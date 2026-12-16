import { createDualPlatformKnipConfig } from "../../../knip.config.base.mjs";

export default createDualPlatformKnipConfig({
  packagePath: "features/flow/asset-detail-about",
  platform: "native",
  entry: [],
  additionalProjectExcludes: ["src/index.ts"],
});
