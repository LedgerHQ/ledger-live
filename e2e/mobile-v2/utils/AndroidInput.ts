import { execFile } from "node:child_process";
import { promisify } from "node:util";
import logger from "@wdio/logger";

const execFileAsync = promisify(execFile);
const inputLogger = logger("Android input");
type Point = { x: number; y: number };

// `input` skips the window-animation wait UiAutomator does on touch down and up
async function input(command: "tap" | "swipe", ...values: number[]) {
  const serial = driver.capabilities.deviceUDID;
  if (!serial) throw new Error("The Android session reports no deviceUDID");
  const args = ["-s", serial, "shell", "input", command];
  const start = Date.now();
  await execFileAsync("adb", [...args, ...values.map(value => String(Math.floor(value)))], {
    timeout: 30_000,
  });
  inputLogger.info(`input ${command} took ${Date.now() - start}ms`);
}

export async function androidTap(element: WebdriverIO.Element) {
  const { x, y } = await element.getLocation();
  const { width, height } = await element.getSize();
  await input("tap", x + width / 2, y + height / 2);
}

export async function androidSwipe(from: Point, to: Point, durationMs: number) {
  await input("swipe", from.x, from.y, to.x, to.y, durationMs);
  // Same settle time as driver.swipe
  // oxlint-disable-next-line wdio/no-pause
  await driver.pause(500);
}
