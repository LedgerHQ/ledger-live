import type { CoinUI, CoinUIHost, CoinUILoaders } from "./contract";
import { emptyCoinUIPromise } from "./internals";

type CoinUIRegistry = {
  load(family: string): Promise<CoinUI>;
  loadHost(): Promise<CoinUIHost>;
  preload(family: string): void;
  forgetFailed(): void;
};

// Attach React use() hint fields so the promise resolves synchronously after settlement.
function annotatePromise<T>(promise: Promise<T>): Promise<T> {
  promise.then(
    value => {
      Object.assign(promise, { status: "fulfilled", value });
    },
    reason => {
      Object.assign(promise, { status: "rejected", reason });
    },
  );
  return promise;
}

// Chunk-load failures are usually transient.
function loadWithRetry<T>(loader: () => Promise<T>, attempts = 3): Promise<T> {
  return loader().catch(error => {
    if (attempts <= 1) throw error;
    return loadWithRetry(loader, attempts - 1);
  });
}

export function createCoinUIRegistry(
  loaders: CoinUILoaders,
  loadAppHost: () => Promise<CoinUIHost>,
): CoinUIRegistry {
  // Cache the promise (not the value) so its reference is stable and use() never re-suspends; a final rejection stays until `forgetFailed`, so React re-reading it throws instead of loading again.
  const cache = new Map<string, Promise<CoinUI>>();
  const failed = new Set<string>();
  let hostPromise: Promise<CoinUIHost> | undefined;
  let hostFailed = false;
  const hasLoader = (family: string) => Object.hasOwn(loaders, family);

  function loadHost(): Promise<CoinUIHost> {
    if (hostPromise) return hostPromise;
    const promise = annotatePromise(loadWithRetry(loadAppHost));
    hostPromise = promise;
    promise.catch(() => {
      if (hostPromise === promise) hostFailed = true;
    });
    return promise;
  }

  function load(family: string): Promise<CoinUI> {
    if (!hasLoader(family)) return emptyCoinUIPromise;
    loadHost().catch(() => undefined);
    const cached = cache.get(family);
    if (cached) return cached;
    const promise = annotatePromise(loadWithRetry(loaders[family]));
    cache.set(family, promise);
    promise.catch(() => {
      if (cache.get(family) === promise) failed.add(family);
    });
    return promise;
  }

  return {
    load,
    loadHost,
    preload(family) {
      load(family).catch(() => undefined);
    },
    forgetFailed() {
      failed.forEach(family => cache.delete(family));
      failed.clear();
      if (hostFailed) {
        hostPromise = undefined;
        hostFailed = false;
      }
    },
  };
}
