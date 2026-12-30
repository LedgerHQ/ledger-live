import type { Device } from "@devtools/protocols/retrieve-connected-devices";
import { HUB_URL } from "../constants.ts";
import { canSelectAndroid, forwardRelayPortToAndroid } from "./androidPort.ts";
import { waitForApps, type WaitMode } from "./apps.ts";
import { ensureRelay } from "./relayProcess.ts";

const CONNECTED_APPS: WaitMode = { timeoutMs: 1_500, appsAreReconnecting: false };
// A running app retries the relay every 5 s at most.
const RECONNECTING_APPS: WaitMode = { timeoutMs: 8_000, appsAreReconnecting: true };

/** Makes the relay reachable, then finds the apps that match `selector`. */
export async function findApps(selector: string | undefined): Promise<Device[]> {
  const changes = await Promise.all([
    ensureRelay(),
    canSelectAndroid(selector) && forwardRelayPortToAndroid(),
  ]);
  const relayBecameReachable = changes.includes(true);
  if (!relayBecameReachable) return waitForApps(HUB_URL, selector, CONNECTED_APPS);

  console.error("Waiting for the app to reach the relay, 8 s at most.");
  return waitForApps(HUB_URL, selector, RECONNECTING_APPS);
}
