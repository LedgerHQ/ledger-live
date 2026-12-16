import { addAttachment } from "@wdio/allure-reporter";
import logger from "@wdio/logger";
import { sanitizeError } from "@ledgerhq/live-e2e-shared";
import { TIMEOUT } from "@ledgerhq/live-e2e-shared/timeouts";
import { getLogs } from "@e2e-mobile/bridge/server";
import { captureDeviceLogs } from "@e2e-mobile/utils/DeviceArtifacts";
import { switchToNativeApp } from "@e2e-mobile/utils/DriverUtils";
import { getLastMergedFeatureFlags } from "@e2e-mobile/utils/InitialisationManager";
import { attachFailureLogsToAllure, attachStderrToAllure } from "@e2e-mobile/utils/LoggingUtils";
import { SpeculosUtils } from "@e2e-mobile/utils/SpeculosUtils";

const diagLogger = logger("Failure Diagnostics");

const FAST_TIMEOUT_MS = 5_000;
const SLOW_TIMEOUT_MS = 15_000;
const GET_LOGS_TIMEOUT_MS = TIMEOUT.medium + 2_000;

async function runBounded<T>(
  operation: (isExpired: () => boolean) => Promise<T>,
  timeoutMs: number,
  label: string,
): Promise<T | undefined> {
  let timedOut = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const safeOperation = operation(() => timedOut).catch(error => {
    diagLogger.warn(`${label} failed: ${sanitizeError(error)}`);
    return undefined;
  });
  const timeout = new Promise<undefined>(resolve => {
    timer = setTimeout(() => {
      timedOut = true;
      diagLogger.warn(`${label} timed out after ${timeoutMs}ms`);
      resolve(undefined);
    }, timeoutMs);
  });

  try {
    const result = await Promise.race([safeOperation, timeout]);
    return timedOut ? undefined : result;
  } finally {
    if (timer) clearTimeout(timer);
  }
}

async function captureNativeViewHierarchy(isExpired: () => boolean): Promise<string | undefined> {
  try {
    await switchToNativeApp();
  } catch (error) {
    diagLogger.warn(`switchToNativeApp failed before getPageSource: ${sanitizeError(error)}`);
  }
  if (isExpired()) return undefined;
  return driver.getPageSource();
}

/** Captures and attaches failure diagnostics to Allure, bounding each fetch so teardown never hangs or leaks into later tests. */
export async function captureFailureDiagnostics(): Promise<void> {
  const screenshotBase64 = await runBounded(
    () => driver.takeScreenshot(),
    FAST_TIMEOUT_MS,
    "takeAppScreenshot",
  );
  if (screenshotBase64) {
    await addAttachment(
      "App Screenshot: Test Failure",
      Buffer.from(screenshotBase64, "base64"),
      "image/png",
    );
  }

  const speculosScreenshots = await runBounded(
    () => SpeculosUtils.captureSpeculosScreenshots(),
    FAST_TIMEOUT_MS,
    "captureSpeculosScreenshots",
  );
  for (const screenshot of speculosScreenshots ?? []) {
    await addAttachment(screenshot.name, screenshot.content, "image/png");
  }

  const speculinhoLogs = await runBounded(
    () => SpeculosUtils.captureSpeculinhoLogs(),
    SLOW_TIMEOUT_MS,
    "captureSpeculinhoLogs",
  );
  for (const log of speculinhoLogs ?? []) {
    await addAttachment(log.name, log.content, "text/plain");
  }

  const startupError = SpeculosUtils.consumeSpeculosStartupError();
  if (startupError) {
    await addAttachment("Speculos startup error", startupError, "text/plain");
  }

  await attachStderrToAllure(SpeculosUtils.consumeFailureStderr());

  const mergedFlags = getLastMergedFeatureFlags();
  if (mergedFlags) {
    await addAttachment(
      "Merged Feature Flags",
      JSON.stringify(mergedFlags, null, 2),
      "application/json",
    );
  }

  const logs = await runBounded(() => getLogs(), GET_LOGS_TIMEOUT_MS, "getLogs");
  if (logs) {
    await attachFailureLogsToAllure(logs);
  }

  const viewHierarchy = await runBounded(
    isExpired => captureNativeViewHierarchy(isExpired),
    SLOW_TIMEOUT_MS,
    "captureNativeViewHierarchy",
  );
  if (viewHierarchy) {
    await addAttachment("Native View Hierarchy at failure", viewHierarchy, "text/xml");
  }

  const deviceLogs = await runBounded(
    () => captureDeviceLogs(),
    SLOW_TIMEOUT_MS,
    "captureDeviceLogs",
  );
  if (deviceLogs) {
    await addAttachment("device.log", deviceLogs, "text/plain");
  }
}
