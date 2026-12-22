import { app } from "electron";
import { enforceLaunchPolicy } from "./launchPolicy";

export function applyLaunchPolicy(): void {
  if (!__LOCKED_DOWN__ || (process.platform !== "darwin" && process.platform !== "win32")) return;
  const argvWithoutAppPath = process.defaultApp ? process.argv.slice(1) : process.argv;
  enforceLaunchPolicy({
    argv: argvWithoutAppPath,
    env: process.env,
    exit: code => app.exit(code),
    warn: message => console.error(message),
  });
}
