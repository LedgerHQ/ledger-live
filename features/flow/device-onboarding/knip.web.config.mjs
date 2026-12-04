import { createDualPlatformKnipConfig } from "../../../knip.config.base.mjs";

export default createDualPlatformKnipConfig({
  packagePath: "features/flow/device-onboarding",
  platform: "web",
  entry: ["src/index.ts", "src/testing.ts", "src/webExports.web.ts"],
  additionalIgnoreDependencies: ["@shared/ui-info-state"],
});
