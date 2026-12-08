import { createDualPlatformKnipConfig } from "../../knip.config.base.mjs";

export default createDualPlatformKnipConfig({
  packagePath: "devtools/modular-drawer",
  platform: "native",
  entry: [],
  additionalProjectExcludes: ["src/index.ts"],
});
