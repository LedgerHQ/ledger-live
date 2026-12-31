import { createDualPlatformKnipConfig } from "../../../knip.config.base.mjs";

export default createDualPlatformKnipConfig({
  packagePath: "features/flow/avatar-picker",
  platform: "native",
  entry: ["src/index.ts"],
});
