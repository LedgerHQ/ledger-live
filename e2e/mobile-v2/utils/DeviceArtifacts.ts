import { spawn, type ChildProcess } from "node:child_process";
import { randomUUID } from "node:crypto";
import { readFile, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { addAttachment } from "@wdio/allure-reporter";
import logger from "@wdio/logger";
import { sanitizeError } from "@ledgerhq/live-e2e-shared";

const artifactsLogger = logger("Device Artifacts");

const ANDROID_VIDEO_TIME_LIMIT_SEC = 360;
const STOP_VIDEO_TIMEOUT_MS = 15_000;

let lastRetry = false;
let androidRecordingActive = false;
let iosRecording: { proc: ChildProcess; filePath: string } | undefined;

export function setLastRetry(isLastRetry: boolean): void {
  lastRetry = isLastRetry;
}

export function shouldCaptureDeviceLogs(): boolean {
  return !process.env.CI || process.env.E2E_DEVICE_LOGS === "true";
}

function getIosSimulatorUdid(): string | undefined {
  const caps = driver.capabilities;
  const udid = caps["appium:udid"] ?? ("udid" in caps ? caps.udid : undefined);
  return typeof udid === "string" && udid ? udid : undefined;
}

export async function startVideoIfLastRetry(): Promise<void> {
  if (!lastRetry && process.env.E2E_FORCE_VIDEO !== "true") return;

  try {
    if (driver.isAndroid) {
      await driver.startRecordingScreen({
        bitRate: 1_000_000,
        videoSize: "720x1280",
        timeLimit: ANDROID_VIDEO_TIME_LIMIT_SEC,
      });
      androidRecordingActive = true;
      return;
    }

    const udid = getIosSimulatorUdid();
    if (!udid) {
      artifactsLogger.warn("Could not start iOS video recording: simulator UDID not found");
      return;
    }
    const filePath = path.join(os.tmpdir(), `wdio-video-${randomUUID()}.mp4`);
    const proc = spawn("xcrun", ["simctl", "io", udid, "recordVideo", "--codec=hevc", filePath], {
      stdio: "ignore",
    });
    iosRecording = { proc, filePath };
  } catch (error) {
    artifactsLogger.warn(`Could not start screen recording: ${sanitizeError(error)}`);
  }
}

async function stopIosRecording(attachToAllure: boolean): Promise<void> {
  if (!iosRecording) return;
  const { proc, filePath } = iosRecording;
  iosRecording = undefined;

  try {
    await new Promise<void>(resolve => {
      const timer = setTimeout(() => {
        proc.kill("SIGKILL");
        resolve();
      }, 10_000);
      proc.once("close", () => {
        clearTimeout(timer);
        resolve();
      });
      proc.kill("SIGINT");
    });

    if (attachToAllure) {
      const videoBuffer = await readFile(filePath);
      if (videoBuffer.length > 0) {
        await addAttachment("Test Failure Video", videoBuffer, "video/mp4");
      }
    }
  } catch (error) {
    artifactsLogger.warn(`Could not stop/attach iOS screen recording: ${sanitizeError(error)}`);
  } finally {
    await rm(filePath, { force: true }).catch(() => {});
  }
}

export async function stopVideoRecording(attachToAllure: boolean): Promise<void> {
  if (iosRecording) {
    await stopIosRecording(attachToAllure);
    return;
  }

  if (!androidRecordingActive) return;
  androidRecordingActive = false;

  let timedOut = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const stopPromise = driver.stopRecordingScreen().catch(error => {
      artifactsLogger.warn(`Could not stop/attach screen recording: ${sanitizeError(error)}`);
      return undefined;
    });
    const timeoutPromise = new Promise<undefined>(resolve => {
      timer = setTimeout(() => {
        timedOut = true;
        artifactsLogger.warn(
          `stopRecordingScreen timed out after ${STOP_VIDEO_TIMEOUT_MS}ms; skipping video attachment`,
        );
        resolve(undefined);
      }, STOP_VIDEO_TIMEOUT_MS);
    });

    const base64Video = await Promise.race([stopPromise, timeoutPromise]);
    if (!timedOut && attachToAllure && base64Video) {
      await addAttachment("Test Failure Video", Buffer.from(base64Video, "base64"), "video/mp4");
    }
  } catch (error) {
    artifactsLogger.warn(`Could not stop/attach screen recording: ${sanitizeError(error)}`);
  } finally {
    if (timer) clearTimeout(timer);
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

/** Captures device logs (`logcat` on Android, `syslog` on iOS) when enabled. */
export async function captureDeviceLogs(): Promise<string | undefined> {
  if (!shouldCaptureDeviceLogs()) return undefined;
  const entries = await driver.getLogs(getLogType());
  if (!entries.length) return undefined;
  return entries.map(formatLogEntry).join("\n");
}
