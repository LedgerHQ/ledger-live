import type { Device } from "@devtools/wire";

/**
 * Picks the app to pair with when the relay's list of connected apps changes: the newest one,
 * unless the current target is still listed (a manual pick holds). `undefined` keeps the target.
 */
export function pickPairingTarget(
  devices: readonly Device[],
  currentTarget: string | undefined,
): string | undefined {
  if (devices.some(device => device.id === currentTarget)) return undefined;
  const newestFirst = [...devices].sort((a, b) => Number(b.id) - Number(a.id));
  return newestFirst[0]?.id;
}
