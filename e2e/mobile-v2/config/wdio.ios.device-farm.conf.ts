import { baseConfig } from "@e2e-mobile/config/wdio.shared.conf";
import { createBridgeToken } from "@e2e-mobile/bridge/server";
import { findFreePort } from "@e2e-mobile/utils/FindFreePort";

const isAppiumService = (service: unknown) => Array.isArray(service) && service[0] === "appium";

/** Runs on the Mac of AWS Device Farm, whose Appium server already knows the app and the simulator. */
export const config: WebdriverIO.Config = {
  ...baseConfig,
  specs: ["./*.spec.js"],
  exclude: [],
  hostname: "127.0.0.1",
  port: 4723,
  path: "/",
  services: baseConfig.services?.filter(service => !isAppiumService(service)),
  onPrepare: () => {},
  onComplete: () => {},
  capabilities: [
    {
      platformName: "iOS",
      "appium:automationName": "XCUITest",
      "appium:newCommandTimeout": 300,
      "appium:wdaLaunchTimeout": 120_000,
      "custom:capa": { websocketPort: 0, wsToken: "" },
      "custom:state": { switchedWebview: undefined },
    },
  ],
  onWorkerStart: async (_cid, caps) => {
    const websocketPort = await findFreePort();
    const wsToken = createBridgeToken();
    Object.assign(caps, {
      "custom:capa": { websocketPort, wsToken },
      "appium:processArguments": {
        args: [
          "-mock",
          "0",
          "-disable_broadcast",
          "1",
          "-E2E",
          "true",
          "-wsPort",
          `${websocketPort}`,
          "-wsToken",
          wsToken,
        ],
      },
    });
  },
};
