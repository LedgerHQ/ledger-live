import { Webview } from "@e2e-mobile/context/SwitchToWebview";

declare global {
  namespace WebdriverIO {
    interface Capabilities {
      /** Set by Appium UiAutomator2 in returned session caps */
      deviceUDID?: string;
      /** Official appium capability but not in the WebdriverIO types yet */
      "appium:prebuiltWDAPath"?: string;
      "custom:capa": {
        websocketPort: number;
        wsToken: string;
      };
      "custom:data"?: {
        isLastRetry: boolean;
        captureBridgeEnv: boolean;
      };
      "custom:state": {
        switchedWebview: Webview | undefined;
      };
    }
    interface Browser {
      getAppIdentifier: () => Promise<string>;
    }
  }
}

export {};
