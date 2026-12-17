import type { SpeculosAppType } from "@ledgerhq/live-e2e-shared/enum/AppInfos";
import {
  specs,
  startSpeculos,
  stopSpeculos,
  takeScreenshot,
  setExchangeDependencies,
  describeSpeculosApps,
  type Dependency,
} from "@ledgerhq/live-e2e-shared/speculos";
import { addAttachment } from "@wdio/allure-reporter";
import { appendDescriptionHtml, escapeHtml } from "@e2e-mobile/utils/AllureUtils";
import { getCapturedStderr } from "@e2e-mobile/utils/LoggingUtils";
import { setEnv } from "@shared/env";
import { sanitizeError } from "@ledgerhq/live-e2e-shared/index";
import { execSync } from "node:child_process";
import {
  fetchSpeculinhoLogs,
  fetchSpeculinhoStatus,
  getSpeculinhoRunIdFromError,
  waitForSpeculosReady,
} from "@ledgerhq/live-e2e-shared/speculosCI";
import { addKnownSpeculos, getEnvs, removeKnownSpeculos } from "@e2e-mobile/bridge/server";
import {
  assertBudgetLeft,
  waitForSpeculosWithinBudget,
} from "@e2e-mobile/utils/SpeculosSetupBudget";
import { trackSpeculos, untrackSpeculos } from "@e2e-mobile/utils/SpeculosTrackingFile";
import logger from "@wdio/logger";

const speculosUtilsLogger = logger("Speculos Utils");

import { CLIUtils } from "@e2e-mobile/utils/CLIUtils";

export type Entry = {
  name: string;
  speculosPort: number;
  deviceId: string;
};

const SPECULOS_STDOUT_MARKER = "--- Speculos stdout ---";
const SPECULOS_STDERR_MARKER = "--- Speculos stderr ---";

async function attachSpeculosOutputToAllure(message: string): Promise<void> {
  if (message.includes(SPECULOS_STDOUT_MARKER)) {
    const afterStdout = message.indexOf(SPECULOS_STDOUT_MARKER) + SPECULOS_STDOUT_MARKER.length;
    const rest = message.slice(afterStdout).replace(/^\n+/, "");
    const endOfStdout = rest.includes(SPECULOS_STDERR_MARKER)
      ? rest.indexOf(SPECULOS_STDERR_MARKER)
      : rest.length;
    const stdout = rest.slice(0, endOfStdout).replace(/\n+$/, "").trim();
    if (stdout) await addAttachment("Speculos stdout", stdout, "text/plain");
  }
  if (message.includes(SPECULOS_STDERR_MARKER)) {
    const afterStderr = message.indexOf(SPECULOS_STDERR_MARKER) + SPECULOS_STDERR_MARKER.length;
    const stderr = message.slice(afterStderr).replace(/^\n+/, "").replace(/\n+$/, "").trim();
    if (stderr) await addAttachment("Speculos stderr", stderr, "text/plain");
  }
}

export class SpeculosUtils {
  /** Device id to API port for the Speculos instances this worker started. */
  private static readonly speculosDevices = new Map<string, number>();
  private static readonly failedRunIds = new Set<string>();
  private static startupErrorMessage: string | undefined;
  private static failureStderr: string | undefined;

  static readonly resetSpeculosDevices = () => {
    SpeculosUtils.speculosDevices.clear();
    SpeculosUtils.failedRunIds.clear();
    SpeculosUtils.startupErrorMessage = undefined;
    SpeculosUtils.failureStderr = undefined;
  };

  static readonly consumeFailureStderr = (): string | undefined => {
    const stderr = SpeculosUtils.failureStderr;
    SpeculosUtils.failureStderr = undefined;
    return stderr;
  };

  static readonly consumeSpeculosStartupError = (): string | undefined => {
    const message = SpeculosUtils.startupErrorMessage;
    SpeculosUtils.startupErrorMessage = undefined;
    return message?.trim() || undefined;
  };

  static readonly captureSpeculinhoLogs = async (): Promise<
    Array<{ name: string; content: string }>
  > => {
    if (!SpeculosUtils.isSpeculosRemote()) return [];

    const deviceIds = new Set<string>([
      ...SpeculosUtils.speculosDevices.keys(),
      ...SpeculosUtils.failedRunIds,
    ]);
    SpeculosUtils.failedRunIds.clear();

    const perDevice = await Promise.all(
      Array.from(deviceIds).map(async deviceId => {
        try {
          const [logs, status] = await Promise.all([
            fetchSpeculinhoLogs(deviceId),
            fetchSpeculinhoStatus(deviceId),
          ]);
          return [
            { name: `Speculos ${deviceId} logs`, content: logs },
            { name: `Speculos ${deviceId} status`, content: status },
          ];
        } catch (error) {
          speculosUtilsLogger.warn(`captureSpeculinhoLogs: ${sanitizeError(error)}`);
          return [];
        }
      }),
    );
    return perDevice.flat();
  };

  static readonly captureSpeculosScreenshots = async (
    perInstanceTimeoutMs = 5_000,
  ): Promise<Array<{ name: string; content: Buffer }>> => {
    const captureOne = async (
      deviceId: string,
      apiPort: number,
    ): Promise<{ name: string; content: Buffer } | undefined> => {
      let timer: ReturnType<typeof setTimeout> | undefined;
      const attempt = (async () => {
        if (SpeculosUtils.isSpeculosRemote()) {
          await waitForSpeculosReady(deviceId, { interval: 2_000, timeout: perInstanceTimeoutMs });
        }
        const screenshot = await takeScreenshot(apiPort);
        return screenshot
          ? { name: `Speculos Screenshot – port ${apiPort}`, content: screenshot }
          : undefined;
      })().catch(error => {
        speculosUtilsLogger.warn(
          `Skipping screenshot for Speculos ${deviceId} (port ${apiPort}): ${sanitizeError(error)}`,
        );
        return undefined;
      });

      const timeout = new Promise<undefined>(resolve => {
        timer = setTimeout(() => {
          speculosUtilsLogger.warn(
            `Speculos screenshot timed out after ${perInstanceTimeoutMs}ms for ${deviceId} (port ${apiPort})`,
          );
          resolve(undefined);
        }, perInstanceTimeoutMs);
      });

      try {
        return await Promise.race([attempt, timeout]);
      } finally {
        if (timer) clearTimeout(timer);
      }
    };

    // Run sequentially with a per-instance timeout: `waitForSpeculosReady` mutates shared
    // remote Speculos URL/token globals read by `takeScreenshot`, so parallel remote captures
    // could mix credentials while sequential per-instance deadlines still preserve healthy shots.
    const screenshots: Array<{ name: string; content: Buffer }> = [];
    for (const [deviceId, apiPort] of SpeculosUtils.speculosDevices.entries()) {
      const result = await captureOne(deviceId, apiPort);
      if (result) {
        screenshots.push(result);
      }
    }
    return screenshots;
  };

  static readonly setExchangeDependencies = (dependencies: Dependency[]) =>
    setExchangeDependencies(dependencies);

  static readonly isSpeculosRemote = (): boolean => process.env.REMOTE_SPECULOS === "true";

  static readonly launchSpeculosDevices = async (
    toStart: SpeculosAppType[],
  ): Promise<Record<string, Entry>> => {
    // Setup all Speculos devices in parallel for better performance
    const results = await Promise.allSettled(
      toStart.map(async app => {
        const device = await SpeculosUtils.launchSpeculos(app.name);

        return {
          name: app.name,
          speculosPort: device.port,
          deviceId: device.id,
        } satisfies Entry;
      }),
    );

    const entries: Entry[] = [];
    const failures: unknown[] = [];
    for (const result of results) {
      if (result.status === "fulfilled") entries.push(result.value);
      else failures.push(result.reason);
    }

    if (failures.length) {
      await Promise.all(
        entries.map(entry =>
          SpeculosUtils.deleteSpeculos(entry.deviceId).catch(error =>
            speculosUtilsLogger.warn(
              `Cleanup after partial launch failure: failed to delete ${entry.deviceId}: ${sanitizeError(error)}`,
            ),
          ),
        ),
      );
      throw new Error(
        `Failed to launch ${failures.length}/${toStart.length} Speculos device(s): ${failures
          .map(error => sanitizeError(error))
          .join("; ")}`,
      );
    }

    return entries.reduce<Record<string, Entry>>((acc, entry) => {
      acc[entry.name] = entry;
      return acc;
    }, {});
  };

  static readonly launchSpeculos = async (appName: string) => {
    // const testName = jestExpect.getState().testPath || "unknown"; TODO: REVIEW
    const testName = "unknown";
    let device;
    try {
      device = await startSpeculos(
        testName ?? "cli_speculos",
        specs[appName.replaceAll(" ", "_")],
        {
          suite: "mobile-e2e",
        },
      );
    } catch (e: unknown) {
      const err = e instanceof Error ? e : new Error(String(e));
      SpeculosUtils.startupErrorMessage = err.message;
      SpeculosUtils.failureStderr = getCapturedStderr();
      const message = ["Speculos failed to start", err.message].filter(Boolean).join("\n\n");
      speculosUtilsLogger.error(message);
      const runId = getSpeculinhoRunIdFromError(e);
      if (runId) {
        SpeculosUtils.failedRunIds.add(runId);
      }
      if (runId && err.name === "SpeculinhoAcquireUnconfirmedError") {
        await trackSpeculos(runId);
      }
      await attachSpeculosOutputToAllure(err.message);
      throw err;
    }

    if (!device) {
      const note =
        "Speculos not started: no device returned. Check SEED, COINAPPS, Docker (local), or SPECULINHO_URL (remote).";
      SpeculosUtils.startupErrorMessage = note;
      SpeculosUtils.failureStderr = getCapturedStderr();
      throw new Error("Speculos not started");
    }

    if (!device.port) {
      const remoteHint = SpeculosUtils.isSpeculosRemote()
        ? " Remote Speculos (Speculinho) did not return an API port — check logs above for POST /acquire errors, SPECULINHO_URL, and SEED."
        : "";
      const message = [
        "Speculos port not set.",
        `deviceId: ${device.id}, appName: ${device.appName ?? appName}${remoteHint}`,
      ].join(" ");
      speculosUtilsLogger.error(message);
      throw new Error(message);
    }
    setEnv("SPECULOS_API_PORT", device.port);
    SpeculosUtils.speculosDevices.set(device.id, device.port);

    await trackSpeculos(device.id);
    speculosUtilsLogger.info("Device info before map set:", {
      port: device.port,
      deviceId: device.id,
    });

    const info = describeSpeculosApps(device);
    speculosUtilsLogger.info(
      `Speculos started for device ${device.id} on port ${device.port}. ${info}`,
    );
    await appendDescriptionHtml(`<p>${escapeHtml(info).replaceAll("\n", "<br>")}</p>`);
    return device;
  };

  static readonly registerSpeculos = (speculosPort: number) => {
    const speculosAddress = process.env.SPECULOS_ADDRESS;
    if (driver.isAndroid && !SpeculosUtils.isSpeculosRemote()) {
      const deviceID = driver.capabilities.deviceUDID ?? driver.capabilities["appium:deviceName"];
      execSync(`adb -s ${deviceID} reverse tcp:${speculosPort} tcp:${speculosPort}`);
    }
    process.env.SPECULOS_API_PORT = speculosPort.toString();
    delete process.env.DEVICE_PROXY_URL;
    CLIUtils.registerSpeculosTransport(speculosPort.toString(), speculosAddress);
    setEnv("SPECULOS_API_PORT", speculosPort);
  };

  static readonly deleteSpeculos = async (deviceId?: string): Promise<number | undefined> => {
    if (!deviceId) {
      if (!SpeculosUtils.speculosDevices.size) {
        speculosUtilsLogger.info("No active Speculos instances to stop.");
        return;
      }

      for (const [id, port] of SpeculosUtils.speculosDevices.entries()) {
        try {
          speculosUtilsLogger.info(`Stopping Speculos with device ${id} and port ${port}`);
          await SpeculosUtils.deleteSpeculos(id);
        } catch (error) {
          speculosUtilsLogger.warn(
            `Failed to stop Speculos with device ${id} port ${port}}: ${sanitizeError(error)}`,
          );
        }
      }
      return;
    }

    const port = await SpeculosUtils.findPortByDeviceId(deviceId);

    let stopped = false;
    try {
      stopped = await stopSpeculos(deviceId);
      if (stopped) {
        speculosUtilsLogger.info(`Speculos successfully stopped for device ${deviceId}`);
      } else {
        speculosUtilsLogger.warn(
          `Release of Speculos ${deviceId} not confirmed; keeping it for cleanup`,
        );
      }
    } catch (error) {
      speculosUtilsLogger.error(`Failed to stop Speculos ${deviceId}: ${sanitizeError(error)}`);
    } finally {
      if (stopped) {
        SpeculosUtils.speculosDevices.delete(deviceId);
        await untrackSpeculos(deviceId);
      }
      setEnv("SPECULOS_API_PORT", 0);
      delete process.env.SPECULOS_API_PORT;
    }

    return port;
  };

  static readonly findPortByDeviceId = async (
    deviceId: string,
    maxAttempts = 3,
    delay = 1000,
  ): Promise<number | undefined> => {
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      speculosUtilsLogger.info(
        `Current speculosDevices map (attempt ${attempt}/${maxAttempts}):`,
        Array.from(SpeculosUtils.speculosDevices.entries())
          .map(([id, p]) => `${id} -> ${p ?? "(null)"}`)
          .join(", "),
      );

      if (SpeculosUtils.speculosDevices.has(deviceId)) {
        return SpeculosUtils.speculosDevices.get(deviceId);
      }

      if (attempt < maxAttempts) {
        speculosUtilsLogger.info(
          `RunId ${deviceId} not found in map, retrying in ${delay}ms (attempt ${attempt}/${maxAttempts})`,
        );
        await new Promise(resolve => setTimeout(resolve, delay));
      }
    }

    return undefined;
  };

  static readonly removeSpeculosAndDeregisterKnownSpeculos = async (deviceId?: string) => {
    if (!deviceId) {
      for (const id of SpeculosUtils.speculosDevices.keys()) {
        try {
          await SpeculosUtils.removeSpeculosAndDeregisterKnownSpeculos(id);
        } catch (error) {
          speculosUtilsLogger.warn(
            `Failed to deregister Speculos with device ${id}: ${sanitizeError(error)}`,
          );
        }
      }
      return;
    }

    const speculosPort = await SpeculosUtils.deleteSpeculos(deviceId);
    if (speculosPort) {
      if (driver.isAndroid && !SpeculosUtils.isSpeculosRemote()) {
        const deviceID = driver.capabilities.deviceUDID ?? driver.capabilities["appium:deviceName"];
        execSync(`adb -s ${deviceID} reverse --remove tcp:${speculosPort}`);
      }
      const knownAddress = SpeculosUtils.getKnownSpeculosAddress(speculosPort);
      removeKnownSpeculos(knownAddress);
    }
  };

  static readonly setupMainSpeculosApp = async (
    // Retry logic for main Speculos app setup with instance recreation
    speculosApp: SpeculosAppType,
    entryMap: Record<string, Entry>,
    deadline: number,
  ): Promise<void> => {
    const main = entryMap[speculosApp.name];
    if (!main) {
      throw new Error(`No entry found for main speculos app: ${speculosApp.name}`);
    }

    const maxRetries = 3;
    let attempt = 0;
    let lastError: unknown;

    while (attempt < maxRetries) {
      assertBudgetLeft(deadline);
      attempt++;

      try {
        speculosUtilsLogger.info(
          `\n🔄 [${speculosApp.name}] Main setup attempt ${attempt}/${maxRetries}`,
        );

        if (SpeculosUtils.isSpeculosRemote()) {
          await waitForSpeculosWithinBudget(main.deviceId, deadline);
        }
        SpeculosUtils.registerSpeculos(main.speculosPort);
        await SpeculosUtils.registerKnownSpeculos(main.speculosPort);
        speculosUtilsLogger.info(
          `✅ [${speculosApp.name}] Main Speculos registered successfully on port ${main.speculosPort}`,
        );

        lastError = undefined;
        break;
      } catch (err) {
        lastError = err;

        if (attempt < maxRetries) {
          assertBudgetLeft(deadline);

          speculosUtilsLogger.info(
            `[${speculosApp.name}] Creating new main Speculos instance for retry`,
          );
          await SpeculosUtils.removeSpeculosAndDeregisterKnownSpeculos(main.deviceId);
          const device = await SpeculosUtils.launchSpeculos(main.name);

          Object.assign(main, { speculosPort: device.port, deviceId: device.id });
        }
      }
    }

    if (lastError) {
      throw new Error(
        `❌ [${speculosApp.name}] Failed to setup main Speculos app after ${maxRetries} attempts: ${sanitizeError(lastError)}`,
      );
    }
  };

  static readonly waitForBridgeEnv = async (
    key: string,
    expectedValue: string,
    attempts = 12,
    delayMs = 500,
  ): Promise<void> => {
    for (let attempt = 1; attempt <= attempts; attempt++) {
      try {
        const envsRaw = await getEnvs();
        if (envsRaw) {
          const envs = JSON.parse(envsRaw) as Record<string, string | undefined>;
          if ((envs[key] ?? "") === expectedValue) return;
        }
      } catch {
        // retry until timeout
      }
      if (attempt < attempts) {
        await new Promise(resolve => setTimeout(resolve, delayMs));
      }
    }
    throw new Error(
      `Bridge env sync failed: expected ${key}="${expectedValue}" after ${attempts} attempts`,
    );
  };

  static readonly getKnownSpeculosAddress = (speculosPort: number): string => {
    const configuredAddress = process.env.SPECULOS_ADDRESS?.trim();
    if (!configuredAddress) {
      return `http://127.0.0.1:${speculosPort}`;
    }

    const normalizedAddress = configuredAddress.startsWith("http")
      ? configuredAddress
      : `http://${configuredAddress}`;
    let end = normalizedAddress.length;
    while (end > 0 && normalizedAddress[end - 1] === "/") end--;
    const withoutTrailingSlash = normalizedAddress.slice(0, end);
    return /:\d+$/.test(withoutTrailingSlash)
      ? withoutTrailingSlash
      : `${withoutTrailingSlash}:${speculosPort}`;
  };

  static readonly registerKnownSpeculos = async (speculosPort: number) => {
    const address = SpeculosUtils.getKnownSpeculosAddress(speculosPort);
    addKnownSpeculos(address);
    await SpeculosUtils.waitForBridgeEnv("DEVICE_PROXY_URL", address);
  };
}

export default SpeculosUtils;
