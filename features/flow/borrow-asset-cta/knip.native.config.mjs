import { createDualPlatformKnipConfig } from "../../../knip.config.base.mjs";

export default createDualPlatformKnipConfig({
  packagePath: "features/flow/borrow-asset-cta",
  platform: "native",
  entry: [],
  additionalProjectExcludes: ["src/index.ts"],
});
