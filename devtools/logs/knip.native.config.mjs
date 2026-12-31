import { createDualPlatformKnipConfig } from "../../knip.config.base.mjs";

export default createDualPlatformKnipConfig({
  packagePath: "devtools/logs",
  platform: "native",
  entry: [],
  additionalProjectExcludes: ["src/index.ts"],
  additionalIgnoreDependencies: [
    "@ledgerhq/crypto-icons",
    "@tanstack/react-virtual",
    "react-inspector",
  ],
});
