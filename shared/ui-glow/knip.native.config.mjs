import { createDualPlatformKnipConfig } from "../../knip.config.base.mjs";

export default createDualPlatformKnipConfig({
  packagePath: "shared/ui-glow",
  platform: "native",
  entry: [],
  additionalProjectExcludes: ["src/web/**"],
});
