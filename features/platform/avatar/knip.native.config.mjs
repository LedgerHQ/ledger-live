import { createDualPlatformKnipConfig } from "../../../knip.config.base.mjs";

export default createDualPlatformKnipConfig({
  packagePath: "features/platform/avatar",
  platform: "native",
  entry: ["src/index.ts"],
});
