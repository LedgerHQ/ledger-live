import { createDualPlatformKnipConfig } from "../../knip.config.base.mjs";

export default createDualPlatformKnipConfig({
  packagePath: "shared/ui-karaoke",
  platform: "native",
  entry: [],
  additionalProjectExcludes: ["src/web/**"],
});
