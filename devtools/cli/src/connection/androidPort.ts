import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { RELAY_PORT } from "../constants.ts";

const run = promisify(execFile);

const SELECTORS_THAT_FIT_ANDROID = new Set([undefined, "lwm", "android"]);

export const canSelectAndroid = (selector: string | undefined) =>
  SELECTORS_THAT_FIT_ANDROID.has(selector);

export const parseAdbDevices = (output: string) =>
  output
    .split("\n")
    .map(line => line.trim().split(/\s+/))
    .filter(([, state]) => state === "device")
    .map(([serial]) => serial);

/** Lets each connected Android device reach the relay on its own localhost, and tells whether one could not before. */
export async function forwardRelayPortToAndroid(): Promise<boolean> {
  try {
    const { stdout } = await run("adb", ["devices"]);
    const port = `tcp:${RELAY_PORT}`;
    const forwards = await Promise.allSettled(
      parseAdbDevices(stdout).map(serial =>
        run("adb", ["-s", serial, "reverse", "--no-rebind", port, port]),
      ),
    );
    return forwards.some(({ status }) => status === "fulfilled");
  } catch {
    return false;
  }
}
