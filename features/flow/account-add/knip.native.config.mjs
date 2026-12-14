import { createDualPlatformKnipConfig } from "../../../knip.config.base.mjs";

export default createDualPlatformKnipConfig({
  packagePath: "features/flow/account-add",
  platform: "native",
  entry: [],
  additionalProjectExcludes: ["src/index.ts"],
});
