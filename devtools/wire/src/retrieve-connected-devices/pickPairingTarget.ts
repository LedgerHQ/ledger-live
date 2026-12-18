import type { Device } from "@devtools/protocols/retrieve-connected-devices";

/**
 * Picks the app to pair with when the relay's list of connected apps changes: the current target
 * while it is still listed (a manual pick holds), else the newest app. No app connected gives
 * `undefined`, so the page reconnects without a target and pairs with the next app to join.
 */
export function pickPairingTarget(
  devices: readonly Device[],
  currentTarget: string | undefined,
): string | undefined {
  if (devices.some(device => device.id === currentTarget)) return currentTarget;
  const newestFirst = [...devices].sort((a, b) => Number(b.id) - Number(a.id));
  return newestFirst[0]?.id;
}
