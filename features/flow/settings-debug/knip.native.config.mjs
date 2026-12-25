import { createDualPlatformKnipConfig } from "../../../knip.config.base.mjs";

export default createDualPlatformKnipConfig({
  packagePath: "features/flow/settings-debug",
  platform: "native",
  entry: [],
  additionalProjectExcludes: [
    "src/screens/DeviceOnboardingQaTool/DeviceOnboardingQaToolView.types.ts",
    "src/screens/AddAccountTool/AddAccountToolView.types.ts",
  ],
});
