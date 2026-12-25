import { createDualPlatformKnipConfig } from "../../knip.config.base.mjs";

export default createDualPlatformKnipConfig({
  packagePath: "devtools/transport-panel",
  platform: "native",
  entry: [],
  additionalProjectExcludes: [
    "src/components/ConnectionStatus/**",
    "src/utils/appLabels.ts",
    "src/utils/statusAppearance.ts",
  ],
});
