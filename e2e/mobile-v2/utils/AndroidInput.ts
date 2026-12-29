import { execFile } from "node:child_process";
import { promisify } from "node:util";
import logger from "@wdio/logger";

const execFileAsync = promisify(execFile);
const inputLogger = logger("Android input");
type Point = { x: number; y: number };
let firstTapDone = false;

async function adb(...args: string[]) {
  const serial = driver.capabilities.deviceUDID;
  if (!serial) throw new Error("The Android session reports no deviceUDID");
  const { stdout } = await execFileAsync("adb", ["-s", serial, ...args], {
    timeout: 30_000,
    maxBuffer: 16 * 1024 * 1024,
  });
  return stdout;
}

// `input` skips the window-animation wait UiAutomator does on touch down and up
async function input(command: "tap" | "swipe", ...values: number[]) {
  const start = Date.now();
  await adb("shell", "input", command, ...values.map(value => String(Math.floor(value))));
  inputLogger.info(`input ${command} took ${Date.now() - start}ms`);
}

// Control: a UiAutomator tap on the status bar does nothing, but still pays the window wait
async function probeUiAutomator() {
  const start = Date.now();
  await driver.execute("mobile: clickGesture", { x: 1, y: 1 });
  const duration = Date.now() - start;
  const { waitForIdleTimeout } = await driver.getSettings();
  inputLogger.info(`probe took ${duration}ms, waitForIdleTimeout=${String(waitForIdleTimeout)}`);
  if (duration < 4000) return;
  const lines = (await adb("logcat", "-d", "-s", "WindowManager:W"))
    .split("\n")
    .filter(line => line.includes("Timed out waiting for animations"));
  inputLogger.info(`animation timeouts in logcat: ${lines.length}\n${lines.slice(-2).join("\n")}`);
}

export async function androidTap(element: WebdriverIO.Element) {
  const isFirstTap = !firstTapDone;
  firstTapDone = true;
  if (isFirstTap) await probeUiAutomator();
  const { x, y } = await element.getLocation();
  const { width, height } = await element.getSize();
  await input("tap", x + width / 2, y + height / 2);
  if (isFirstTap) await probeUiAutomator();
}

export async function androidSwipe(from: Point, to: Point, durationMs: number) {
  await input("swipe", from.x, from.y, to.x, to.y, durationMs);
  // Same settle time as driver.swipe
  // oxlint-disable-next-line wdio/no-pause
  await driver.pause(500);
}
