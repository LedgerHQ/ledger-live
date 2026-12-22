import { app } from "electron";
import { enforceLaunchPolicy } from "./launchPolicy";

export function applyLaunchPolicy(): void {
  if (!__LOCKED_DOWN__ || (process.platform !== "darwin" && process.platform !== "win32")) return;
  enforceLaunchPolicy({
    argv: process.argv,
    env: process.env,
    exit: code => app.exit(code),
    warn: message => console.error(message),
  });
}
