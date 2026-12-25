import type { Device } from "@devtools/protocols/retrieve-connected-devices";

const newestFirst = (devices: readonly Device[]) =>
  [...devices].sort((a, b) => Number(b.id) - Number(a.id));

/**
 * Picks the app to pair with when the relay's list of connected apps changes. With a
 * `preferredAppId`, such as `lld`, it pairs with that app as soon as it is connected. Otherwise,
 * or while that app is not connected, it keeps the current target while it is still listed (a
 * manual pick holds), else pairs with the newest app. No app connected gives `undefined`, so the
 * page reconnects without a target and pairs with the next app to join.
 */
export function pickPairingTarget(
  devices: readonly Device[],
  currentTarget: string | undefined,
  preferredAppId?: string,
): string | undefined {
  const preferred = preferredAppId ? devices.filter(device => device.appId === preferredAppId) : [];
  const candidates = preferred.length > 0 ? preferred : devices;
  if (candidates.some(device => device.id === currentTarget)) return currentTarget;
  return newestFirst(candidates)[0]?.id;
}
