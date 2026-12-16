import { createDualPlatformKnipConfig } from "../../knip.config.base.mjs";

export default createDualPlatformKnipConfig({
  packagePath: "shared/ui-floating-button",
  platform: "native",
  entry: [],
  additionalProjectExcludes: ["src/index.ts"],
});
