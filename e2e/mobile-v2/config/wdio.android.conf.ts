import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { baseConfig } from "@e2e-mobile/config/wdio.shared.conf";
import { createBridgeToken } from "@e2e-mobile/bridge/server";
import { findFreePort } from "@e2e-mobile/utils/FindFreePort";
import { WorkerPool } from "@e2e-mobile/workers/WorkerPool";

const execFileAsync = promisify(execFile);

const ANIMATION_SCALES = [
  "window_animation_scale",
  "transition_animation_scale",
  "animator_duration_scale",
] as const;

async function enableEmulatorAnimations() {
  const { stdout } = await execFileAsync("adb", ["devices"]);
  const serials = stdout
    .split("\n")
    .slice(1)
    .map(line => line.trim().split(/\s+/))
    .filter(([, state]) => state === "device")
    .map(([serial]) => serial);

  await Promise.all(
    serials.flatMap(serial =>
      ANIMATION_SCALES.map(key =>
        execFileAsync("adb", ["-s", serial, "shell", "settings", "put", "global", key, "1.0"]),
      ),
    ),
  );
}

const getAppPath = () => {
  const architecture = process.env.CI ? "x86_64" : "arm64-v8a";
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

const workerConfigs: WebdriverIO.Capabilities[] = Array.from(
  { length: Number(process.env.E2E_WDIO_INSTANCES) || 1 },
  (_, i) =>
    ({
      platformName: "Android",
      port: 4723 + i,
      // first emulator has no suffix
      "appium:avd": i === 0 ? "Android_Emulator" : `Android_Emulator_${i + 1}`,
      "appium:systemPort": 8201 + i,
      "appium:chromedriverPort": 8210 + i,
      "custom:capa": { websocketPort: 8098 + i, wsToken: createBridgeToken() },
      "appium:automationName": "UiAutomator2",
      "appium:adbExecTimeout": 30_000,
      "appium:ensureWebviewsHavePages": true,
      "appium:settings[waitForIdleTimeout]": 0,
      "appium:autoGrantPermissions": true,
      "custom:state": { switchedWebview: undefined },
      "appium:app": getAppPath(),
      ...(process.env.E2E_WDIO_ANDROID_VERSION
        ? { "appium:platformVersion": process.env.E2E_WDIO_ANDROID_VERSION }
        : {}),
    }) satisfies WebdriverIO.Capabilities,
);

const workerPool = new WorkerPool(workerConfigs);

export const config: WebdriverIO.Config = {
  ...baseConfig,
  onPrepare: async function (cfg, capabilities) {
    if (typeof baseConfig.onPrepare === "function") {
      await baseConfig.onPrepare(cfg, capabilities);
    }
    await enableEmulatorAnimations();
  },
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
    Object.assign(caps, {
      ...emulator,
      "custom:capa": { websocketPort, wsToken },
      "appium:optionalIntentArguments": [
        `-e mock "0"`,
        `-e wsPort ${websocketPort}`,
        `-e wsToken ${wsToken}`,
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
