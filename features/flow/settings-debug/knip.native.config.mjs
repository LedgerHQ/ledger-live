import { createDualPlatformKnipConfig } from "../../../knip.config.base.mjs";

export default createDualPlatformKnipConfig({
  packagePath: "features/flow/settings-debug",
  platform: "native",
  entry: [],
  additionalProjectExcludes: [
    "src/logic/mockAccountsTool.ts",
    "src/screens/MockAccountsTool/MockAccountsToolView.types.ts",
    "src/screens/DeviceOnboardingQaTool/DeviceOnboardingQaToolView.types.ts",
  ],
});
