import { addAttachment } from "@wdio/allure-reporter";
import logger from "@wdio/logger";
import { sanitizeError } from "@ledgerhq/live-e2e-shared";
import { TIMEOUT } from "@ledgerhq/live-e2e-shared/timeouts";
import { getLogs } from "@e2e-mobile/bridge/server";
import { switchToNativeApp } from "@e2e-mobile/context/SwitchToNativeApp";
import { captureDeviceLogs } from "@e2e-mobile/utils/DeviceArtifacts";
import { attachFailureLogsToAllure, attachStderrToAllure } from "@e2e-mobile/utils/LoggingUtils";
import { SpeculosUtils } from "@e2e-mobile/utils/SpeculosUtils";
import { runWithTimeout } from "@e2e-mobile/utils/TimeoutUtils";

const diagLogger = logger("Failure Diagnostics");

const FAST_TIMEOUT_MS = 5_000;
const SLOW_TIMEOUT_MS = 15_000;
const GET_LOGS_TIMEOUT_MS = TIMEOUT.medium + 2_000;

async function captureNativeViewHierarchy(isExpired: () => boolean): Promise<string | undefined> {
  if (driver.capabilities["custom:state"]?.switchedWebview) {
    try {
      await switchToNativeApp();
    } catch (error) {
      diagLogger.warn(`switchToNativeApp failed before getPageSource: ${sanitizeError(error)}`);
    }
  }
  if (isExpired()) return undefined;
  return driver.getPageSource();
}

/** Captures and attaches failure diagnostics to Allure, bounding each fetch so teardown never hangs or leaks into later tests. */
export async function captureFailureDiagnostics(): Promise<void> {
  const screenshotBase64 = await runWithTimeout(
    () => driver.takeScreenshot(),
    FAST_TIMEOUT_MS,
    "takeAppScreenshot",
    diagLogger,
  );
  if (screenshotBase64) {
    await addAttachment(
      "App Screenshot: Test Failure",
      Buffer.from(screenshotBase64, "base64"),
      "image/png",
    );
  }

  const speculosScreenshots = await SpeculosUtils.captureSpeculosScreenshots(FAST_TIMEOUT_MS);
  for (const screenshot of speculosScreenshots) {
    await addAttachment(screenshot.name, screenshot.content, "image/png");
  }

  const speculinhoLogs = await runWithTimeout(
    () => SpeculosUtils.captureSpeculinhoLogs(),
    SLOW_TIMEOUT_MS,
    "captureSpeculinhoLogs",
    diagLogger,
  );
  for (const log of speculinhoLogs ?? []) {
    await addAttachment(log.name, log.content, "text/plain");
  }

  await attachStderrToAllure();

  const logs = await runWithTimeout(() => getLogs(), GET_LOGS_TIMEOUT_MS, "getLogs", diagLogger);
  if (logs) {
    await attachFailureLogsToAllure(logs);
  }

  const viewHierarchy = await runWithTimeout(
    isExpired => captureNativeViewHierarchy(isExpired),
    SLOW_TIMEOUT_MS,
    "captureNativeViewHierarchy",
    diagLogger,
  );
  if (viewHierarchy) {
    await addAttachment("Native View Hierarchy at failure", viewHierarchy, "text/xml");
  }

  const deviceLogs = await runWithTimeout(
    () => captureDeviceLogs(),
    SLOW_TIMEOUT_MS,
    "captureDeviceLogs",
    diagLogger,
  );
  if (deviceLogs) {
    await addAttachment("device.log", deviceLogs, "text/plain");
  }
}
