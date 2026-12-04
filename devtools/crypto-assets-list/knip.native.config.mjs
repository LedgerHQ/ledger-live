import { createDualPlatformKnipConfig } from "../../knip.config.base.mjs";

export default createDualPlatformKnipConfig({
  packagePath: "devtools/crypto-assets-list",
  platform: "native",
  entry: [],
  additionalProjectExcludes: ["src/index.ts"],
});
