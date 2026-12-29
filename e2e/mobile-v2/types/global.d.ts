import type { PartialFeatures } from "@shared/feature-flags";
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
        /** Port of the Device Connect that serves this worker's AWS device. */
        deviceConnectPort?: number;
      };
      "custom:data"?: {
        isLastRetry: boolean;
        captureBridgeEnv: boolean;
      };
      "custom:state": {
        switchedWebview: Webview | undefined;
        /** The app's resolved flags as of the last `setFeatureFlags()`, read through `utils/featureFlags`. */
        featureFlags?: PartialFeatures;
      };
    }
    interface Browser {
      getAppIdentifier: () => Promise<string>;
    }
  }
}

export {};
