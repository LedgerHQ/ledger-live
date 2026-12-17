import { spawn, type ChildProcess } from "node:child_process";
import { randomUUID } from "node:crypto";
import { readFile, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { addAttachment } from "@wdio/allure-reporter";
import logger from "@wdio/logger";
import { sanitizeError } from "@ledgerhq/live-e2e-shared";
import { runWithTimeout } from "@e2e-mobile/utils/TimeoutUtils";

const artifactsLogger = logger("Device Artifacts");

const ANDROID_VIDEO_TIME_LIMIT_SEC = 360;
const STOP_VIDEO_TIMEOUT_MS = 15_000;
const XCRUN_BIN = "/usr/bin/xcrun";

export function shouldCaptureDeviceLogs(): boolean {
  return !process.env.CI || process.env.E2E_DEVICE_LOGS === "true";
}

function getIosSimulatorUdid(): string | undefined {
  const caps = driver.capabilities;
  const udid = caps["appium:udid"] ?? ("udid" in caps ? caps.udid : undefined);
  return typeof udid === "string" && udid ? udid : undefined;
}

/**
 * Manages per-worker screen recording for the last retry attempt.
 * - Android uses Appium's `startRecordingScreen` / `stopRecordingScreen`.
 * - iOS Simulator uses `/usr/bin/xcrun simctl io <udid> recordVideo` because XCUITest's
 *   `startRecordingScreen` failed on macOS CI (`ffmpeg` exited with code 69 probing WDA's
 *   MJPEG stream on 127.0.0.1:9100 even with `appium:mjpegServerPort` configured).
 */
export class DeviceVideoRecorder {
  private androidRecordingActive = false;
  private iosRecording: { proc: ChildProcess; filePath: string } | undefined;

  async startIfEnabled(isLastRetry: boolean): Promise<void> {
    if (!isLastRetry && process.env.E2E_FORCE_VIDEO !== "true") return;
    if (this.androidRecordingActive || this.iosRecording) return;

    try {
      if (driver.isAndroid) {
        await driver.startRecordingScreen({
          bitRate: 1_000_000,
          videoSize: "720x1280",
          timeLimit: ANDROID_VIDEO_TIME_LIMIT_SEC,
        });
        this.androidRecordingActive = true;
        return;
      }

      const udid = getIosSimulatorUdid();
      if (!udid) {
        artifactsLogger.warn("Could not start iOS video recording: simulator UDID not found");
        return;
      }
      const filePath = path.join(os.tmpdir(), `wdio-video-${randomUUID()}.mp4`);
      const proc = spawn(
        XCRUN_BIN,
        ["simctl", "io", udid, "recordVideo", "--codec=hevc", filePath],
        {
          stdio: "ignore",
        },
      );
      const recording = { proc, filePath };
      proc.on("error", error => {
        artifactsLogger.warn(`iOS screen recording process error: ${sanitizeError(error)}`);
        if (this.iosRecording === recording) {
          this.iosRecording = undefined;
        }
      });
      this.iosRecording = recording;
    } catch (error) {
      artifactsLogger.warn(`Could not start screen recording: ${sanitizeError(error)}`);
    }
  }

  async stop(attachToAllure: boolean): Promise<void> {
    if (this.iosRecording) {
      await this.stopIosRecording(attachToAllure);
      return;
    }

    if (!this.androidRecordingActive) return;
    this.androidRecordingActive = false;

    const base64Video = await runWithTimeout(
      () => driver.stopRecordingScreen(),
      STOP_VIDEO_TIMEOUT_MS,
      "stopRecordingScreen",
      artifactsLogger,
    );
    if (attachToAllure && base64Video) {
      await addAttachment("Test Failure Video", Buffer.from(base64Video, "base64"), "video/mp4");
    }
  }

  private async stopIosRecording(attachToAllure: boolean): Promise<void> {
    if (!this.iosRecording) return;
    const { proc, filePath } = this.iosRecording;
    this.iosRecording = undefined;

    try {
      if (proc.exitCode === null && proc.signalCode === null) {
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
      }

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
}

function getLogType(): "logcat" | "syslog" {
  return driver.isAndroid ? "logcat" : "syslog";
}

function toLogString(value: unknown): string {
  if (typeof value === "string") return value;
  if (typeof value === "number" || typeof value === "boolean") return String(value);
  if (value === null || value === undefined) return "";
  try {
    return JSON.stringify(value) ?? "";
  } catch {
    return "";
  }
}

function formatLogEntry(entry: unknown): string {
  if (typeof entry !== "object" || entry === null) return toLogString(entry);
  const record = entry;
  const timestamp =
    "timestamp" in record && record.timestamp
      ? new Date(Number(record.timestamp)).toISOString()
      : "";
  const levelText = "level" in record ? toLogString(record.level) : "";
  const level = levelText ? `[${levelText}]` : "";
  const message = "message" in record ? toLogString(record.message) : "";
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
