import { addAttachment } from "@wdio/allure-reporter";
import logger from "@wdio/logger";
import { sanitizeError } from "@ledgerhq/live-e2e-shared";

const artifactsLogger = logger("Device Artifacts");

let lastRetry = false;
let videoRecordingActive = false;

export function setLastRetry(isLastRetry: boolean): void {
  lastRetry = isLastRetry;
}

export function shouldCaptureDeviceLogs(): boolean {
  return !process.env.CI || process.env.E2E_DEVICE_LOGS === "true";
}

export async function startVideoIfLastRetry(): Promise<void> {
  if (!lastRetry && process.env.E2E_FORCE_VIDEO !== "true") return;

  try {
    const options = driver.isAndroid
      ? { bitRate: 1_000_000, videoSize: "720x1280" }
      : { videoType: "h264" };
    await driver.startRecordingScreen(options);
    videoRecordingActive = true;
  } catch (error) {
    artifactsLogger.warn(`Could not start screen recording: ${sanitizeError(error)}`);
  }
}

export async function stopVideoRecording(attachToAllure: boolean): Promise<void> {
  if (!videoRecordingActive) return;
  videoRecordingActive = false;

  try {
    const base64Video = await driver.stopRecordingScreen();
    if (attachToAllure && base64Video) {
      await addAttachment("Test Failure Video", Buffer.from(base64Video, "base64"), "video/mp4");
    }
  } catch (error) {
    artifactsLogger.warn(`Could not stop/attach screen recording: ${sanitizeError(error)}`);
  }
}

function getLogType(): "logcat" | "syslog" {
  return driver.isAndroid ? "logcat" : "syslog";
}

function formatLogEntry(entry: unknown): string {
  if (typeof entry !== "object" || entry === null) return String(entry);
  const record = entry;
  const timestamp =
    "timestamp" in record && record.timestamp
      ? new Date(Number(record.timestamp)).toISOString()
      : "";
  const level = "level" in record && record.level ? `[${String(record.level)}]` : "";
  const message = "message" in record && record.message ? String(record.message) : "";
  return [timestamp, level, message].filter(Boolean).join(" ");
}

/** Drains the device log buffer before a test starts so failure logs stay scoped to that test. */
export async function clearDeviceLogs(): Promise<void> {
  if (!shouldCaptureDeviceLogs()) return;
  try {
    await driver.getLogs(getLogType());
  } catch (error) {
    artifactsLogger.warn(`Could not clear device logs: ${sanitizeError(error)}`);
  }
}

/** Attaches device logs (`logcat` on Android, `syslog` on iOS) to Allure when enabled. */
export async function attachDeviceLogs(): Promise<void> {
  if (!shouldCaptureDeviceLogs()) return;
  try {
    const entries = await driver.getLogs(getLogType());
    if (!entries.length) return;
    const formatted = entries.map(formatLogEntry).join("\n");
    await addAttachment("device.log", formatted, "text/plain");
  } catch (error) {
    artifactsLogger.warn(`Could not capture device logs: ${sanitizeError(error)}`);
  }
}
