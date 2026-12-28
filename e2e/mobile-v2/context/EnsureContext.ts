import { switchToNativeApp } from "./SwitchToNativeApp";
import { switchToWebview, Webview } from "./SwitchToWebview";

/* Switch to the required context based on the current state and final target */
export async function ensureContext(target: Webview | undefined) {
  const { switchedWebview } = driver.capabilities["custom:state"];
  if (target && target.title === switchedWebview?.title) return;
  if (switchedWebview) await switchToNativeApp();
  if (target) await switchToWebview(target);
}
