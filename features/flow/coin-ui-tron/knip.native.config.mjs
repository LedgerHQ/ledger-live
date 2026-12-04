import { createDualPlatformKnipConfig } from "../../../knip.config.base.mjs";

export default createDualPlatformKnipConfig({
  packagePath: "features/flow/coin-ui-tron",
  platform: "native",
  entry: ["src/index.ts"],
});
