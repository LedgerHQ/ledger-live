import { execFile } from "node:child_process";
import { promisify } from "node:util";
import logger from "@wdio/logger";

const execFileAsync = promisify(execFile);
const splashLogger = logger("Splash diagnostics");

async function adb(...args: string[]) {
  const serial = driver.capabilities.deviceUDID;
  if (!serial) throw new Error("The Android session reports no deviceUDID");
  const { stdout } = await execFileAsync("adb", ["-s", serial, ...args], {
    timeout: 30_000,
    maxBuffer: 32 * 1024 * 1024,
  });
  return stdout.split("\n");
}

async function bestEffort(action: () => Promise<void>) {
  try {
    await action();
  } catch (error) {
    splashLogger.warn(`could not read the device: ${String(error)}`);
  }
}

// A bigger buffer keeps the launch-time warning until the session ends
export async function keepSystemLog() {
  await bestEffort(async () => {
    await adb("logcat", "-G", "16M");
  });
}

export async function reportSplashReveal() {
  await bestEffort(async () => {
    const log = await adb(
      "logcat",
      "-d",
      "-v",
      "time",
      "-s",
      "ActivityTaskManager:W",
      "WindowManager:W",
    );
    const handovers = log.filter(line => line.includes("transferring splash screen timeout"));
    const waits = log.filter(line => line.includes("Timed out waiting for animations"));
    const windows = await adb("shell", "dumpsys", "window", "windows");
    const reveals = windows.filter(line => line.includes("starting_reveal"));
    splashLogger.info(
      `summary handoverTimeouts=${handovers.length} animationTimeouts=${waits.length} revealLines=${reveals.length}`,
    );
    for (const line of [...handovers, ...waits.slice(-1), ...reveals.slice(0, 3)]) {
      splashLogger.info(line.trim());
    }
    // The next session on this emulator starts from an empty log
    await adb("logcat", "-c");
  });
}
