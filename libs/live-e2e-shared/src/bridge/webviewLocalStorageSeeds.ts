import type { WebviewLocalStorageSeed } from "./types";

/** Seeds for the next init; keeps removing keys earlier seeds wrote. */
export function replaceWebviewLocalStorageSeeds(
  previous: readonly WebviewLocalStorageSeed[],
  next?: WebviewLocalStorageSeed,
): WebviewLocalStorageSeed[] {
  // A removal stays until a seed for that host writes the key.
  const written = new Map<string, Set<string>>();
  for (const { hostnamePrefix, entries, removedKeys = [] } of previous) {
    const keys = written.get(hostnamePrefix) ?? new Set<string>();
    [...removedKeys, ...Object.keys(entries)].forEach(key => keys.add(key));
    written.set(hostnamePrefix, keys);
  }
  const stale = [...written].flatMap(([hostnamePrefix, keys]) => {
    const removedKeys = [...keys].filter(
      key => hostnamePrefix !== next?.hostnamePrefix || !(key in next.entries),
    );
    return removedKeys.length > 0 ? [{ hostnamePrefix, entries: {}, removedKeys }] : [];
  });
  return next ? [...stale, next] : stale;
}
