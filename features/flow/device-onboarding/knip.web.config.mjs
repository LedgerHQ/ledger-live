import { createDualPlatformKnipConfig } from "../../../knip.config.base.mjs";

export default createDualPlatformKnipConfig({
  packagePath: "features/flow/device-onboarding",
  platform: "web",
  entry: ["src/index.ts", "src/testing.ts", "src/webExports.web.ts"],
  additionalIgnoreDependencies: [
    "@shared/analytics-react",
    "@shared/lottie",
    "@shared/ui-glow",
    "@shared/ui-info-state",
    "@shared/ui-karaoke",
  ],
});
