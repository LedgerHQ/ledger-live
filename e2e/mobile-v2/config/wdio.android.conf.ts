import { baseConfig } from "@e2e-mobile/config/wdio.shared.conf";
import { createBridgeToken } from "@e2e-mobile/bridge/server";
import {
  AWS_BRIDGE_HOST,
  AWS_CONNECTION_RETRY_TIMEOUT,
  forwardDevicePortToHost,
  getAttachedDeviceSerial,
  getAwsAppiumCapabilities,
  getAwsDeviceCapabilities,
  getDeviceConnectPort,
  pointAdbAtDeviceConnect,
  usesAwsAppium,
} from "@e2e-mobile/utils/AwsDeviceFarm";
import { getDeviceProvider } from "@e2e-mobile/utils/DeviceProvider";
import { findFreePort } from "@e2e-mobile/utils/FindFreePort";
import { WorkerPool } from "@e2e-mobile/workers/WorkerPool";

const INSTANCES_COUNT = Number(process.env.E2E_WDIO_INSTANCES) || 1;
const isAwsDevice = getDeviceProvider() === "aws";
const isAwsAppium = isAwsDevice && usesAwsAppium;
if (isAwsDevice) pointAdbAtDeviceConnect(getDeviceConnectPort(0));

const getAppPath = () => {
  const architecture = process.env.CI || isAwsDevice ? "x86_64" : "arm64-v8a";
  const basePath = "../../apps/ledger-live-mobile/android/app/build/outputs/apk";
  const paths = {
    e2e: `${basePath}/e2e/app-${architecture}-e2e.apk`,
    prerelease: `${basePath}/e2ePreRelease/app-${architecture}-e2ePreRelease.apk`,
    debug: `${basePath}/debug/app-${architecture}-debug.apk`,
  };
  if (process.env.E2E_DEBUG_APP) return paths.debug;
  if (process.env.PRODUCTION === "true") return paths.prerelease;
  return paths.e2e;
};

const getLocalAppiumCapabilities = (index: number) => ({
  port: 4723 + index,
  ...getDeviceCapabilities(index),
  "appium:systemPort": 8201 + index,
  "appium:chromedriverPort": 8210 + index,
  "appium:app": getAppPath(),
});

const getDeviceCapabilities = (index: number) =>
  isAwsDevice
    ? getAwsDeviceCapabilities(index)
    : {
        // first emulator has no suffix
        "appium:avd": index === 0 ? "Android_Emulator" : `Android_Emulator_${index + 1}`,
        "appium:adbExecTimeout": 30_000,
      };

const workerConfigs: WebdriverIO.Capabilities[] = Array.from(
  { length: INSTANCES_COUNT },
  (_, i) =>
    ({
      platformName: "Android",
      ...(isAwsAppium ? getAwsAppiumCapabilities(i) : getLocalAppiumCapabilities(i)),
      "custom:capa": {
        websocketPort: 8098 + i,
        wsToken: createBridgeToken(),
        ...(isAwsDevice ? { deviceConnectPort: getDeviceConnectPort(i) } : {}),
      },
      "appium:automationName": "UiAutomator2",
      // Outlasts the setup budget, whose CLI seeding sends Appium no command
      "appium:newCommandTimeout": 300,
      "appium:ensureWebviewsHavePages": true,
      "appium:disableWindowAnimation": true,
      "appium:autoGrantPermissions": true,
      "custom:state": { switchedWebview: undefined },
      ...(process.env.E2E_WDIO_ANDROID_VERSION
        ? { "appium:platformVersion": process.env.E2E_WDIO_ANDROID_VERSION }
        : {}),
    }) satisfies WebdriverIO.Capabilities,
);

const adoptAwsDevice = async (capabilities: WebdriverIO.Capabilities) => {
  const { deviceConnectPort = getDeviceConnectPort(0) } = capabilities["custom:capa"];
  pointAdbAtDeviceConnect(deviceConnectPort);
  driver.capabilities["custom:state"] ??= { switchedWebview: undefined };
  driver.capabilities.deviceUDID = await getAttachedDeviceSerial(deviceConnectPort);
};

const awsDeviceConfig = {
  connectionRetryTimeout: AWS_CONNECTION_RETRY_TIMEOUT,
  before: [baseConfig.before ?? [], adoptAwsDevice].flat(),
} satisfies Partial<WebdriverIO.Config>;

const awsAppiumConfig = {
  services: baseConfig.services?.filter(
    service => !(Array.isArray(service) && service[0] === "appium"),
  ),
  // These logs would print the Appium address
  logLevels: { webdriver: "warn", "@wdio/utils": "warn" },
} satisfies Partial<WebdriverIO.Config>;

const workerPool = new WorkerPool(workerConfigs);

export const config: WebdriverIO.Config = {
  ...baseConfig,
  ...(isAwsDevice ? awsDeviceConfig : {}),
  ...(isAwsAppium ? awsAppiumConfig : {}),
  // ============
  // Capabilities
  // ============
  // For all capabilities please check
  // https://github.com/appium/appium-uiautomator2-driver
  capabilities: [workerConfigs[0] /* template; instances are differentiated in onWorkerStart */],
  /**
   * Gets executed before a worker process is spawned and can be used to initialize specific service
   * for that worker as well as modify runtime environments in an async fashion.
   * @param  {string} cid      capability id (e.g 0-0)
   * @param  {object} caps     object containing capabilities for session that will be spawn in the worker
   * @param  {object} specs    specs to be run in the worker process
   * @param  {object} args     object that will be merged with the main configuration once worker is initialized
   * @param  {object} execArgv list of string arguments passed to the worker process
   */
  onWorkerStart: async function (cid, caps, specs, args, execArgv) {
    // dynamic websocket to reduce port clash
    const websocketPort = await findFreePort();
    const wsToken = createBridgeToken();

    // update the worker's capabilities with the acquired emulator from the pool
    const emulator = await workerPool.acquire(cid);
    const { deviceConnectPort } = emulator["custom:capa"];
    if (deviceConnectPort) await forwardDevicePortToHost(deviceConnectPort, websocketPort);
    Object.assign(caps, {
      ...emulator,
      "custom:capa": { ...emulator["custom:capa"], websocketPort, wsToken },
      "appium:optionalIntentArguments": [
        `-e mock "0"`,
        `-e wsPort ${websocketPort}`,
        `-e wsToken ${wsToken}`,
        ...(isAwsDevice ? [`-e wsHost ${AWS_BRIDGE_HOST}`] : []),
        `-e disable_broadcast 1`,
        `-e E2E true`,
      ].join(" "),
    });
  },

  /**
   * Gets executed just after a worker process has exited.
   * @param  {string} cid      capability id (e.g 0-0)
   * @param  {number} exitCode 0 - success, 1 - fail
   * @param  {object} specs    specs to be run in the worker process
   * @param  {number} retries  number of retries used
   */
  onWorkerEnd: function (cid, exitCode, specs, retries) {
    workerPool.release(cid);
  },
};
