import { createDualPlatformKnipConfig } from "../../../knip.config.base.mjs";

export default createDualPlatformKnipConfig({
  packagePath: "features/flow/coin-ui-tron",
  platform: "web",
  entry: ["src/index.ts"],
});
