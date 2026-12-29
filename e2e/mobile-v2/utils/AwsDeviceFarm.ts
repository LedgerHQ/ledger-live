import { execFile } from "node:child_process";
import { connect } from "node:net";
import { promisify } from "node:util";
import { SevereServiceError } from "webdriverio";
import { relaySpeculos } from "@e2e-mobile/utils/SpeculosRelay";

const execFileAsync = promisify(execFile);

const FIRST_DEVICE_CONNECT_PORT = 5038;

/** Device Connect attaches one device per port, so each device of the run has its own. */
export const getDeviceConnectPort = (index: number) => FIRST_DEVICE_CONNECT_PORT + index;

export const AWS_BRIDGE_HOST = "127.0.0.1";

const awsDeviceCapabilities = {
  "appium:deviceName": "AWS Device Farm",
  "appium:suppressKillServer": true,
  // AWS refuses the `dumpsys power` call behind the lock screen check
  "appium:skipUnlock": true,
  "appium:adbExecTimeout": 120_000,
  "appium:androidInstallTimeout": 600_000,
  "appium:uiautomator2ServerInstallTimeout": 120_000,
  "appium:uiautomator2ServerLaunchTimeout": 120_000,
} satisfies Partial<WebdriverIO.Capabilities>;

export const getAwsDeviceCapabilities = (index: number) => ({
  ...awsDeviceCapabilities,
  "appium:adbPort": getDeviceConnectPort(index),
});

/**
 * Addresses of the Appium servers AWS runs next to the devices, one per device, separated by spaces.
 * Anyone who has one controls the session.
 */
const awsAppiumUrls = process.env.E2E_AWS_APPIUM_URL?.split(/\s+/).filter(Boolean) ?? [];

export const usesAwsAppium = awsAppiumUrls.length > 0;

export function getAwsAppiumCapabilities(index: number) {
  const awsAppiumUrl = awsAppiumUrls[index];
  if (!awsAppiumUrl || !URL.canParse(awsAppiumUrl)) {
    throw new Error(`E2E_AWS_APPIUM_URL has no valid URL for device ${index + 1}`);
  }
  const { protocol, hostname, port, pathname } = new URL(awsAppiumUrl);
  return {
    protocol: protocol.replace(":", ""),
    hostname,
    port: Number(port) || 443,
    path: pathname,
    "appium:skipUnlock": true,
  } satisfies Partial<WebdriverIO.Capabilities>;
}

export const AWS_CONNECTION_RETRY_TIMEOUT = 900_000;

/** Points every later `adb` call of this process at the device behind the port. */
export function pointAdbAtDeviceConnect(port: number): void {
  process.env.ANDROID_ADB_SERVER_PORT = String(port);
}

/** Checks the port first: with nothing listening, `adb` would start its own server there. */
export async function ensureAwsDeviceAttached(port: number): Promise<void> {
  if (!(await isDeviceConnectListening(port))) {
    throw new SevereServiceError(
      `Device Connect is not listening on port ${port}. Run: devicefarm-connect bridge start --port ${port} --allow-adb-reverse`,
    );
  }
  if (!(await getAttachedDeviceSerial(port))) {
    throw new SevereServiceError(
      `No AWS device is attached on port ${port}. Run: devicefarm-connect device add --session-arn "<session ARN>"`,
    );
  }
}

export async function getAttachedDeviceSerial(port: number): Promise<string | undefined> {
  const { stdout } = await runAdb(port, "devices");
  return /^(\S+)\tdevice$/m.exec(stdout)?.[1];
}

function runAdb(port: number, ...args: string[]) {
  return execFileAsync("adb", ["-P", String(port), ...args]);
}

function isDeviceConnectListening(port: number): Promise<boolean> {
  return new Promise(resolve => {
    const socket = connect(port, "127.0.0.1");
    socket.once("connect", () => {
      socket.destroy();
      resolve(true);
    });
    socket.once("error", () => resolve(false));
  });
}

/** Drops what an earlier worker forwarded, then forwards only `hostPort`. */
export async function forwardDevicePortToHost(port: number, hostPort: number): Promise<void> {
  await runAdb(port, "reverse", "--remove-all");
  await runAdb(port, "reverse", `tcp:${hostPort}`, `tcp:${hostPort}`);
}

/** Makes a Speculos that only this machine can reach available on the device's own loopback. */
export async function relaySpeculosToAwsDevice(address: string): Promise<string> {
  const relayPort = await relaySpeculos(address);
  await execFileAsync("adb", ["reverse", `tcp:${relayPort}`, `tcp:${relayPort}`]);
  return `http://127.0.0.1:${relayPort}`;
}
