/// <reference types="jest" />
/// <reference types="jest-dom" />

declare const INDEX_URL: string;
declare const __DATADOG_APPLICATION_ID__: string | null;
declare const __DATADOG_CLIENT_TOKEN__: string | null;
declare const __DATADOG_SITE__: string | null;
declare const __DATADOG_ENV__: string | null;
declare const __APP_VERSION__: string;
declare const __GIT_REVISION__: string;
declare const __PRODUCTION__: boolean;
declare const __LOCKED_DOWN__: boolean;
declare const __PRERELEASE__: string;
declare const __CHANNEL__: string;
declare const __static: string;
declare const __DEV__: boolean;
declare const __UPDATE_CHECK_PUBKEY__: string | null;
declare const __BUILD_ENVS__: Record<string, string>;
declare const __FIREBASE_ENV_CONFIGS__: Record<
  string,
  import("@firebase/app").FirebaseOptions | null
> | null;

declare module "*.css";

declare module "*.svg";
declare module "*.png";
declare module "*.jpg";
declare module "*.webp";
declare module "*.webm";
declare module "*.mp4";
declare module "*.lottie" {
  const src: string;
  export default src;
}

type Store = import("redux").Store;
type Device = import("@ledgerhq/live-common/hw/actions/types").Device;
type ReplaySubject = import("rxjs").ReplaySubject<unknown>;
type ListAppResult = import("@ledgerhq/live-common/apps/types").ListAppsResult;
type TransactionRaw = import("@ledgerhq/live-common/generated/types").TransactionRaw;
type Transaction = import("@ledgerhq/live-common/generated/types").Transaction;
type UpdateStatus = import("./src/main/updater/init").UpdateStatus;
type FeatureId = import("@shared/feature-flags").FeatureId;
type Feature = import("@shared/feature-flags").Feature;
type EnvName = import("@shared/env").EnvName;

interface RawEvents {
  [key: string]: unknown;
}

declare namespace NodeJS {
  interface Process {
    // Set by the Electron binary: true only in Mac App Store / Windows Store variants.
    mas?: boolean;
    windowsStore?: boolean;
  }
}

declare namespace Electron {
  interface BrowserWindow {
    name?: string;
  }

  interface App {
    dirname?: string;
  }
}

interface Window {
  // Read through `~/renderer/bridge`, which checks the version.
  lld: import("./src/bridge/contract").LedgerBridge;

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  __REDUX_DEVTOOLS_EXTENSION_COMPOSE__: any;

  api: {
    appDirname: string;
    appLoaded: () => void;
    reloadRenderer: () => void;
  };

  // for debugging purposes
  ledger: {
    store: Store;
    addDevice: (device: Device) => void;
    removeDevice: (device: Device) => void;
    resetDevices: () => void;
    getMockServerSessionToken: () => string | undefined;
    setSpeculosTarget: (address: string, sessionToken?: string) => Promise<void>;
  };

  // used for the analytics, initialized in the index.html
  // eslint-disable-next-line
  analytics: any;

  getAllFeatureFlags: (appLanguage: string) => Partial<{ [key in FeatureId]: Feature }>;
  getAllEnvs: () => { [key in EnvName]: unknown };
  saveLogs: (path: string) => void;

  // for mocking purposes apparently?
  // eslint-disable-next-line
  mock: {
    fromTransactionRaw: (rawTransaction: TransactionRaw) => Promise<Transaction>;
    updater?: {
      setStatus?: (a: UpdateStatus) => void;
      quitAndInstall?: () => void;
    };
    events: {
      test: number;
      queue: Record<string, unknown>[];
      history: Record<string, unknown>[];
      subject: ReplaySubject;
      parseRawEvents: (rawEvents: RawEvents | RawEvents[], maybeKey?: string) => unknown;
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      emitter: any;
      mockDeviceEvent: (...args: RawEvents[]) => void;
      exposed: {
        mockListAppsResult: (
          appDesc: string,
          installedDesc: string,
          deviceInfo: import("@ledgerhq/types-live").DeviceInfo,
          deviceModelId?: import("@ledgerhq/types-devices").DeviceModelId,
        ) => ListAppResult;
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        deviceInfo155: any;
      };
    };
  };
}

// Add variables to the global scope (`declare const` does not seem to work here):

declare var api: Window["api"] | undefined; // eslint-disable-line no-var

// Allow custom properties on global/globalThis (tests, splash lift, etc.)
declare global {
  interface GlobalThis {
    [key: string]: any;
  }
}
