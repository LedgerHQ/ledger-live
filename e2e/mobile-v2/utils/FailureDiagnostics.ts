import { addAttachment } from "@wdio/allure-reporter";
import logger from "@wdio/logger";
import { sanitizeError } from "@ledgerhq/live-e2e-shared";
import { TIMEOUT } from "@ledgerhq/live-e2e-shared/timeouts";
import { getLogs } from "@e2e-mobile/bridge/server";
import { attachDeviceLogs } from "@e2e-mobile/utils/DeviceArtifacts";
import { getLastMergedFeatureFlags } from "@e2e-mobile/utils/InitialisationManager";
import { attachFailureLogsToAllure, attachStderrToAllure } from "@e2e-mobile/utils/LoggingUtils";
import { SpeculosUtils } from "@e2e-mobile/utils/SpeculosUtils";

const diagLogger = logger("Failure Diagnostics");

const FAST_TIMEOUT_MS = 5_000;
const SLOW_TIMEOUT_MS = 15_000;
const GET_LOGS_TIMEOUT_MS = TIMEOUT.medium + 2_000;

async function runBounded<T>(
  operation: Promise<T>,
  timeoutMs: number,
  label: string,
): Promise<T | undefined> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<undefined>(resolve => {
    timer = setTimeout(() => {
      diagLogger.warn(`${label} timed out after ${timeoutMs}ms`);
      resolve(undefined);
    }, timeoutMs);
  });

  try {
    return await Promise.race([operation, timeout]);
  } catch (error) {
    diagLogger.warn(`${label} failed: ${sanitizeError(error)}`);
    return undefined;
  } finally {
    if (timer) clearTimeout(timer);
  }
}

async function attachAppScreenshot(): Promise<void> {
  const base64 = await driver.takeScreenshot();
  if (base64) {
    await addAttachment("App Screenshot: Test Failure", Buffer.from(base64, "base64"), "image/png");
  }
}

async function attachViewHierarchy(): Promise<void> {
  const xml = await driver.getPageSource();
  if (xml) {
    await addAttachment("Native View Hierarchy at failure", xml, "text/xml");
  }
}

/** Captures and attaches failure diagnostics to Allure, bounding each step so teardown never hangs. */
export async function captureFailureDiagnostics(): Promise<void> {
  await runBounded(attachAppScreenshot(), FAST_TIMEOUT_MS, "attachAppScreenshot");
  await runBounded(
    SpeculosUtils.takeSpeculosScreenshot(),
    FAST_TIMEOUT_MS,
    "takeSpeculosScreenshot",
  );
  await runBounded(
    SpeculosUtils.attachSpeculinhoLogsToAllure(),
    SLOW_TIMEOUT_MS,
    "attachSpeculinhoLogsToAllure",
  );
  await runBounded(
    SpeculosUtils.attachSpeculosStartupErrorToAllure(),
    FAST_TIMEOUT_MS,
    "attachSpeculosStartupErrorToAllure",
  );
  await runBounded(
    attachStderrToAllure(SpeculosUtils.consumeFailureStderr()),
    FAST_TIMEOUT_MS,
    "attachStderrToAllure",
  );

  const mergedFlags = getLastMergedFeatureFlags();
  if (mergedFlags) {
    await runBounded(
      addAttachment(
        "Merged Feature Flags",
        JSON.stringify(mergedFlags, null, 2),
        "application/json",
      ),
      FAST_TIMEOUT_MS,
      "attachMergedFeatureFlags",
    );
  }

  const logs = await runBounded(getLogs(), GET_LOGS_TIMEOUT_MS, "getLogs");
  if (logs) {
    await runBounded(attachFailureLogsToAllure(logs), SLOW_TIMEOUT_MS, "attachFailureLogsToAllure");
  }

  await runBounded(attachViewHierarchy(), SLOW_TIMEOUT_MS, "attachViewHierarchy");
  await runBounded(attachDeviceLogs(), SLOW_TIMEOUT_MS, "attachDeviceLogs");
}
