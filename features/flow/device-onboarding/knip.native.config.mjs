import { createDualPlatformKnipConfig } from "../../../knip.config.base.mjs";

export default createDualPlatformKnipConfig({
  packagePath: "features/flow/device-onboarding",
  platform: "native",
  entry: ["src/index.native.ts", "src/nativeExports.native.ts", "src/testing.ts"],
  additionalProjectExcludes: ["src/index.ts"],
});
