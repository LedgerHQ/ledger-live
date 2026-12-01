import { createDualPlatformKnipConfig } from "../../knip.config.base.mjs";

export default createDualPlatformKnipConfig({
  packagePath: "devtools/wallet-features",
  platform: "native",
  entry: [],
  additionalProjectExcludes: ["src/index.ts"],
});
