import { allure } from "jest-allure2-reporter/api";
import {
  specs,
  startSpeculos,
  stopSpeculos,
  takeScreenshot,
  setExchangeDependencies,
  describeSpeculosApps,
} from "@ledgerhq/live-e2e-shared/speculos";
import { getEnv, setEnv } from "@shared/env";
import { device, log } from "detox";
import {
  waitForSpeculosReady,
  fetchSpeculinhoLogs,
  fetchSpeculinhoStatus,
  getSpeculinhoRunIdFromError,
} from "@ledgerhq/live-e2e-shared/speculosCI";
import { knownSpeculosAddress } from "@ledgerhq/live-e2e-shared/speculosAddress";
import { setSpeculosApiPort } from "@ledgerhq/live-e2e-shared/speculosDriver";
import { showSpeculosScreen } from "@ledgerhq/live-e2e-shared/speculosScreen";
import { isSpeculosRemote } from "@e2e/helpers/commonHelpers";
import { addKnownSpeculos, getEnvs, removeKnownSpeculos } from "@e2e/bridge/server";
import { CLI } from "@e2e/utils/cliUtils";
import { retryUntilTimeout } from "@e2e/utils/retry";
import { promises as fs } from "fs";
import path from "path";

import { sanitizeError } from "@ledgerhq/live-e2e-shared/index";
import { getCapturedStderr } from "@e2e/utils/loggingUtils";
import { escapeHtml } from "@e2e/helpers/allure/allure-helper";
import { INTERVAL, TIMEOUT } from "@e2e/utils/timeouts";

const SPECULOS_STDOUT_MARKER = "--- Speculos stdout ---";
const SPECULOS_STDERR_MARKER = "--- Speculos stderr ---";

function attachSpeculosOutputToAllure(message: string): Promise<void> {
  const promises: Promise<void>[] = [];
  try {
    if (message.includes(SPECULOS_STDOUT_MARKER)) {
      const afterStdout = message.indexOf(SPECULOS_STDOUT_MARKER) + SPECULOS_STDOUT_MARKER.length;
      const rest = message.slice(afterStdout).replace(/^\n+/, "");
      const endOfStdout = rest.includes(SPECULOS_STDERR_MARKER)
        ? rest.indexOf(SPECULOS_STDERR_MARKER)
        : rest.length;
      const stdout = rest.slice(0, endOfStdout).replace(/\n+$/, "").trim();
      if (stdout) {
        promises.push(
          allure.attachment("Speculos stdout", stdout, "text/plain").then(() => undefined),
        );
      }
    }
    if (message.includes(SPECULOS_STDERR_MARKER)) {
      const afterStderr = message.indexOf(SPECULOS_STDERR_MARKER) + SPECULOS_STDERR_MARKER.length;
      const stderr = message.slice(afterStderr).replace(/^\n+/, "").replace(/\n+$/, "").trim();
      if (stderr) {
        promises.push(
          allure.attachment("Speculos stderr", stderr, "text/plain").then(() => undefined),
        );
      }
    }
    return Promise.all(promises).then(() => undefined);
  } catch {
    return Promise.resolve();
  }
}

// Re-export setExchangeDependencies to ensure the same module instance is used
export { setExchangeDependencies };

type SpeculosId = { deviceId: string };

export const ARTIFACTS_DIR = path.resolve("artifacts");
const SPECULOS_TRACKING_FILE = path.join(ARTIFACTS_DIR, `speculos-instances.${process.pid}.json`);
export const SPECULOS_TRACKING_FILE_PATTERN = /^speculos-instances\.(?<ownerPid>\d+)\.json$/;

let trackingFileQueue: Promise<void> = Promise.resolve();

function updateTrackingFile(update: (instances: SpeculosId[]) => SpeculosId[]): Promise<void> {
  const run = trackingFileQueue.then(async () => writeInstances(update(await readInstances())));
  trackingFileQueue = run.catch(() => {});
  return run;
}

// Register in tracking file for cross-process cleanup
async function writeSpeculosInFile(deviceId: string) {
  try {
    await updateTrackingFile(instances => [...instances, { deviceId }]);
  } catch (error) {
    log.warn("E2E", `⚠️ Failed to register Speculos instance ${deviceId}:`, sanitizeError(error));
  }
}

async function removeSpeculosFromFile(deviceId: string) {
  try {
    await updateTrackingFile(instances => instances.filter(inst => inst.deviceId !== deviceId));
  } catch (error) {
    log.warn("E2E", `⚠️ Failed to unregister Speculos instance ${deviceId}:`, sanitizeError(error));
  }
}

async function readInstances(): Promise<SpeculosId[]> {
  try {
    const content = await fs.readFile(SPECULOS_TRACKING_FILE, "utf-8");
    return JSON.parse(content);
  } catch {
    return [];
  }
}

async function writeInstances(instances: SpeculosId[]) {
  await fs.mkdir(path.dirname(SPECULOS_TRACKING_FILE), { recursive: true });
  await fs.writeFile(SPECULOS_TRACKING_FILE, JSON.stringify(instances, null, 2));
}

export async function launchSpeculos(appName: string) {
  const testName = jestExpect.getState().testPath || "unknown";
  let device;
  try {
    device = await startSpeculos(testName ?? "cli_speculos", specs[appName.replace(/ /g, "_")], {
      suite: "mobile-e2e",
    });
  } catch (e: unknown) {
    const err = e instanceof Error ? e : new Error(String(e));
    globalThis.speculosStartupErrorMessage = err.message;
    globalThis.speculosFailureStderr = getCapturedStderr();
    const failedRunId = getSpeculinhoRunIdFromError(e);
    if (failedRunId) {
      (globalThis.speculosFailedRunIds ??= new Set()).add(failedRunId);
    }
    const mayHaveStarted = err.name === "SpeculinhoAcquireUnconfirmedError";
    if (failedRunId && mayHaveStarted) {
      await writeSpeculosInFile(failedRunId);
    }
    await attachSpeculosOutputToAllure(err.message);
    const message = ["[E2E Setup] Speculos failed to start.", err.message]
      .filter(Boolean)
      .join("\n\n");
    log.error("E2E Setup", message);
    throw new Error(message);
  }

  if (!device) {
    const note =
      "[E2E Setup] Speculos not started: no device returned. Check SEED, COINAPPS, Docker (local), or SPECULINHO_URL + Speculinho /acquire (remote).";
    globalThis.speculosStartupErrorMessage = note;
    globalThis.speculosFailureStderr = getCapturedStderr();
    log.error("E2E Setup", "[E2E Setup] Speculos not started");
    throw new Error("[E2E Setup] Speculos not started");
  }
  if (!device.port) {
    const remoteHint = isSpeculosRemote()
      ? " Remote Speculos (Speculinho) did not return an API port — check logs above for POST /acquire errors, SPECULINHO_URL, and SEED."
      : "";
    const message = [
      "[E2E Setup] Speculos port not set.",
      `deviceId: ${device.id}, appName: ${device.appName ?? appName}${remoteHint}`,
    ].join(" ");
    log.error("E2E Setup", message);
    throw new Error(message);
  }
  setEnv("SPECULOS_API_PORT", device.port);
  speculosDevices.set(device.id, device.port);

  await writeSpeculosInFile(device.id);
  log.info("E2E Setup", "Device info before map set:", {
    port: device.port,
    deviceId: device.id,
  });

  const info = describeSpeculosApps(device);
  allure.descriptionHtml(`<p>SPECULOS<br>${escapeHtml(info).replaceAll("\n", "<br>")}</p>`);

  return device;
}

type FindPortByDeviceIdOptions = {
  deviceId: string;
  maxAttempts?: number;
  delay?: number;
};

async function findPortByDeviceId(options: FindPortByDeviceIdOptions): Promise<number | undefined> {
  const { deviceId, maxAttempts = 3, delay = INTERVAL.medium } = options;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    log.info(
      "E2E",
      `Current speculosDevices map (attempt ${attempt}/${maxAttempts}):`,
      Array.from(speculosDevices.entries())
        .map(([id, p]) => `${id} -> ${p ?? "(null)"}`)
        .join(", "),
    );

    if (speculosDevices.has(deviceId)) {
      return speculosDevices.get(deviceId);
    }

    if (attempt < maxAttempts) {
      log.info(
        "E2E",
        `RunId ${deviceId} not found in map, retrying in ${delay}ms (attempt ${attempt}/${maxAttempts})`,
      );
      await new Promise(resolve => setTimeout(resolve, delay));
    }
  }

  return undefined;
}

export async function deleteSpeculos(deviceId?: string): Promise<number | undefined> {
  if (!deviceId) {
    if (!speculosDevices.size) {
      log.info("E2E", "No active Speculos instances to stop.");
      return;
    }

    const tasks = Array.from(speculosDevices.entries()).map(async ([deviceId, port]) => {
      try {
        log.info("E2E", `Stopping Speculos with device ${deviceId} and port ${port}}`);
        await deleteSpeculos(deviceId);
      } catch (error) {
        log.error(
          "E2E",
          `Failed to stop Speculos with device ${deviceId} port ${port}}: ${sanitizeError(error)}`,
        );
      }
    });
    await Promise.all(tasks);
    return;
  }

  const port = await findPortByDeviceId({ deviceId });
  let stopped = false;
  try {
    stopped = await stopSpeculos(deviceId);
    if (stopped) {
      log.info("E2E", `Speculos successfully stopped for device ${deviceId}`);
    } else {
      log.warn("E2E", `Release of Speculos ${deviceId} not confirmed; keeping it for cleanup`);
    }
  } catch (error) {
    log.error("E2E", `Failed to stop Speculos ${deviceId}: ${sanitizeError(error)}`);
  } finally {
    if (stopped) {
      speculosDevices.delete(deviceId);
      await removeSpeculosFromFile(deviceId);
    }
    setEnv("SPECULOS_API_PORT", 0);
    delete process.env.SPECULOS_API_PORT;
  }

  return port;
}

export async function attachSpeculinhoLogsToAllure() {
  if (!isSpeculosRemote()) {
    return;
  }

  const deviceIds = new Set<string>(speculosDevices.keys());
  for (const runId of globalThis.speculosFailedRunIds ?? []) {
    deviceIds.add(runId);
  }
  globalThis.speculosFailedRunIds?.clear();

  for (const deviceId of deviceIds) {
    try {
      const [logs, status] = await Promise.all([
        fetchSpeculinhoLogs(deviceId),
        fetchSpeculinhoStatus(deviceId),
      ]);
      await allure.attachment(`Speculos ${deviceId} logs`, logs, "text/plain");
      await allure.attachment(`Speculos ${deviceId} status`, status, "text/plain");
    } catch (error) {
      log.warn("E2E", `attachSpeculinhoLogsToAllure: ${sanitizeError(error)}`);
    }
  }
}

// Sweep every Speculos instance known to this process and any orphan still recorded in this process tracking file.
export async function cleanupAllSpeculos(): Promise<void> {
  await deleteSpeculos();

  const orphans = await readInstances();
  if (!orphans.length) return;

  log.warn("E2E", `Releasing ${orphans.length} orphan Speculos instance(s) from tracking file`);
  const unreleased = await Promise.all(
    orphans.map(async orphan => {
      try {
        if (await stopSpeculos(orphan.deviceId)) return [];
      } catch (error) {
        log.warn("E2E", `Orphan release failed for ${orphan.deviceId}: ${sanitizeError(error)}`);
      }
      return [orphan];
    }),
  );
  await writeInstances(unreleased.flat());
}

export async function takeSpeculosScreenshot() {
  for (const [deviceId, apiPort] of speculosDevices.entries()) {
    if (isSpeculosRemote()) {
      try {
        await waitForSpeculosReady(deviceId, {
          interval: INTERVAL.slow,
          timeout: TIMEOUT.xlarge,
        });
      } catch {
        log.warn("E2E", `Skipping screenshot: Speculos with ${deviceId} unreachable.`);
        continue;
      }
    }

    const screenshot = await takeScreenshot(apiPort);
    if (screenshot) {
      await allure.attachment(`Speculos Screenshot – port ${apiPort}`, screenshot, "image/png");
    }
  }
}

export async function registerSpeculos(speculosPort: number) {
  const speculosAddress = process.env.SPECULOS_ADDRESS;
  if (!isSpeculosRemote()) {
    await device.reverseTcpPort(speculosPort);
  }
  process.env.SPECULOS_API_PORT = speculosPort.toString();
  delete process.env.DEVICE_PROXY_URL;
  CLI.registerSpeculosTransport({ apiPort: speculosPort.toString(), speculosAddress });
  setEnv("SPECULOS_API_PORT", speculosPort);
}

function restoreProcessEnv(name: string, value: string | undefined) {
  if (value === undefined) {
    delete process.env[name];
  } else {
    process.env[name] = value;
  }
}

/**
 * Runs `work` on a Speculos of its own, then puts the caller's device back.
 *
 * `registerSpeculos` restores the port but reads SPECULOS_ADDRESS and SPECULOS_SESSION_TOKEN as it
 * finds them, so a remote device — identified by URL, not port, and protected by its own token —
 * needs both restored here too.
 */
export async function withTemporarySpeculos<T>(
  appName: string,
  work: () => Promise<T>,
): Promise<T> {
  const previousPort = getEnv("SPECULOS_API_PORT");
  const previousAddress = process.env.SPECULOS_ADDRESS;
  const previousSessionToken = process.env.SPECULOS_SESSION_TOKEN;
  const speculos = await launchSpeculos(appName);
  try {
    // A remote /acquire returns a sentinel port before the pod exists, and the readiness poll is
    // what publishes this device's SPECULOS_ADDRESS; registering first sends the work to the
    // caller's device instead.
    if (isSpeculosRemote()) {
      await waitForSpeculosReady(speculos.id);
    }
    await registerSpeculos(speculos.port);
    return await work();
  } finally {
    // deleteSpeculos clears SPECULOS_API_PORT, so the caller's device is restored after it, and a
    // failed release must neither skip that nor replace the error `work` threw.
    await deleteSpeculos(speculos.id).catch(error =>
      log.warn(
        "E2E",
        `Could not release temporary Speculos ${speculos.id}: ${sanitizeError(error)}`,
      ),
    );
    restoreProcessEnv("SPECULOS_ADDRESS", previousAddress);
    restoreProcessEnv("SPECULOS_SESSION_TOKEN", previousSessionToken);
    if (previousPort > 0) {
      await registerSpeculos(previousPort);
    }
  }
}

/** Like `withTemporarySpeculos`, but relaunchable and host-only. */
export async function withRelaunchableSpeculos<T>(
  work: (relaunch: (appName: string) => Promise<{ port: number }>) => Promise<T>,
): Promise<T> {
  const previousPort = getEnv("SPECULOS_API_PORT");
  const previousAddress = process.env.SPECULOS_ADDRESS;
  const previousSessionToken = process.env.SPECULOS_SESSION_TOKEN;
  let currentId: string | undefined;
  const release = async () => {
    if (!currentId) return;
    const id = currentId;
    currentId = undefined;
    await deleteSpeculos(id).catch(error =>
      log.warn("E2E", `Could not release temporary Speculos ${id}: ${sanitizeError(error)}`),
    );
  };
  // No ADB reverse or app transport, so a lost emulator cannot block it.
  const relaunch = async (appName: string) => {
    await release();
    const speculos = await launchSpeculos(appName);
    currentId = speculos.id;
    if (isSpeculosRemote()) await waitForSpeculosReady(speculos.id);
    setSpeculosApiPort(speculos.port);
    return speculos;
  };
  try {
    return await work(relaunch);
  } finally {
    await release();
    restoreProcessEnv("SPECULOS_ADDRESS", previousAddress);
    restoreProcessEnv("SPECULOS_SESSION_TOKEN", previousSessionToken);
    if (previousPort > 0) setSpeculosApiPort(previousPort);
  }
}

/** How long the app may take to report an env value the test just pushed over the bridge. */
const BRIDGE_ENV_SYNC_TIMEOUT = 15_000;

type WaitForBridgeEnvOptions = {
  key: string;
  expectedValue: string;
  timeout?: number;
  interval?: number;
};

async function waitForBridgeEnv(options: WaitForBridgeEnvOptions): Promise<void> {
  const {
    key,
    expectedValue,
    timeout = BRIDGE_ENV_SYNC_TIMEOUT,
    interval = INTERVAL.short,
  } = options;
  try {
    await retryUntilTimeout({
      fn: async () => {
        const envsRaw = await getEnvs();
        const envs = envsRaw ? (JSON.parse(envsRaw) as Record<string, string | undefined>) : {};
        if ((envs[key] ?? "") !== expectedValue) {
          throw new Error(`env ${key} not yet "${expectedValue}"`);
        }
      },
      timeout,
      interval,
      cancellable: true,
    });
  } catch (cause) {
    const reason = cause instanceof Error ? cause.message : String(cause);
    throw new Error(
      `Bridge env sync failed: expected ${key}="${expectedValue}" after ${timeout}ms — ${reason}`,
      { cause },
    );
  }
}

export async function registerKnownSpeculos(speculosPort: number) {
  const address = knownSpeculosAddress(process.env.SPECULOS_ADDRESS, speculosPort);
  await addKnownSpeculos(address);
  await waitForBridgeEnv({ key: "DEVICE_PROXY_URL", expectedValue: address });
}

export async function removeSpeculosAndDeregisterKnownSpeculos(deviceId?: string) {
  if (!deviceId) {
    await Promise.all(
      Array.from(speculosDevices.keys(), id => removeSpeculosAndDeregisterKnownSpeculos(id)),
    );
    return;
  }

  const speculosPort = await deleteSpeculos(deviceId);
  if (speculosPort) {
    if (!isSpeculosRemote()) {
      try {
        await device.unreverseTcpPort(speculosPort);
      } catch (e) {
        log.warn(`unreverseTcpPort(${speculosPort}) failed: ${sanitizeError(e)}`);
      }
    }
    await removeKnownSpeculos(knownSpeculosAddress(process.env.SPECULOS_ADDRESS, speculosPort));
    await waitForBridgeEnv({ key: "DEVICE_PROXY_URL", expectedValue: "" });
  }
}

/** Replaces the app's Speculos with a fresh one running `appName`. */
export async function relaunchSpeculos(appName: string) {
  await removeSpeculosAndDeregisterKnownSpeculos();
  const speculos = await launchSpeculos(appName);
  if (isSpeculosRemote()) await waitForSpeculosReady(speculos.id);
  await registerSpeculos(speculos.port);
  await registerKnownSpeculos(speculos.port);
  await showSpeculosScreen(speculos.id);
  return speculos;
}
