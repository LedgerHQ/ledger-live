import type { WebviewLocalStorageSeed } from "@ledgerhq/live-e2e-shared/bridge/types";

let seeds: WebviewLocalStorageSeed[] = [];

export const webviewLocalStorageSeedStore = {
  replace(next: WebviewLocalStorageSeed[]) {
    seeds = next;
  },
  get(): readonly WebviewLocalStorageSeed[] {
    return seeds;
  },
};

export function buildWebviewLocalStorageSeedScript(
  seedsToApply: readonly WebviewLocalStorageSeed[],
): string | undefined {
  if (seedsToApply.length === 0) return undefined;
  return String.raw`
try {
  ${JSON.stringify(seedsToApply)}.forEach(function (seed) {
    var prefix = seed.hostnamePrefix;
    if (!prefix || window.location.hostname.indexOf(prefix) !== 0) return;
    (seed.removedKeys || []).forEach(function (key) {
      window.localStorage.removeItem(key);
    });
    Object.keys(seed.entries).forEach(function (key) {
      window.localStorage.setItem(key, seed.entries[key]);
    });
  });
} catch (e) {}
`;
}
