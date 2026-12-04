import { makeLRUCache } from "@ledgerhq/live-network/cache";
import type { CryptoCurrency } from "@domain/entity-currency-crypto";
import type { BridgeCacheSystem } from "@ledgerhq/types-live";
import { getCurrencyBridge } from "./";

const defaultCacheStrategy = {
  preloadMaxAge: 5 * 60 * 1000,
};
export function makeBridgeCacheSystem({
  saveData,
  getData,
}: {
  saveData: (currency: CryptoCurrency, data: unknown) => Promise<void>;
  getData: (currency: CryptoCurrency) => Promise<unknown | null | undefined>;
}): BridgeCacheSystem {
  const hydrateCurrency = async (currency: CryptoCurrency) => {
    const value = await getData(currency);
    const bridge = await getCurrencyBridge(currency);
    bridge.hydrate?.(value, currency);
    return value;
  };

  // `request` is the newest strategy read applied to the entry.
  const lruCaches: Record<string, { ttl: number; request: number; cache: () => Promise<unknown> }> =
    {};
  const strategyRequests: Record<string, number> = {};
  // Per currency: preloads started, the newest one committed, and the queue of commits.
  const preloadRuns: Record<string, { started: number; committed: number; tail: Promise<void> }> =
    {};

  const prepareCurrency = async (
    currency: CryptoCurrency,
    { forceUpdate }: { forceUpdate: boolean } = { forceUpdate: false },
  ) => {
    const request = (strategyRequests[currency.id] = (strategyRequests[currency.id] ?? 0) + 1);
    const bridge = await getCurrencyBridge(currency);
    const { preloadMaxAge } = {
      ...defaultCacheStrategy,
      ...(bridge.getPreloadStrategy && (await bridge.getPreloadStrategy(currency))),
    };
    let entry = lruCaches[currency.id];
    // The strategy read is async: a read that resolves after a newer one must not undo its TTL.
    const outdated = entry !== undefined && entry.request > request;
    const ttl = outdated ? entry.ttl : preloadMaxAge;

    if (entry && !outdated) entry.request = request;

    if (!entry || entry.ttl !== ttl || forceUpdate) {
      const cache = makeLRUCache(
        async () => {
          if (!bridge.preload) return undefined;
          const run = (preloadRuns[currency.id] ??= {
            started: 0,
            committed: 0,
            tail: Promise.resolve(),
          });
          const sequence = ++run.started;
          const preloaded = await bridge.preload(currency);
          if (!preloaded) return preloaded;

          // Commits run one at a time, so saves land in order. A preload outlived by a newer cache,
          // or by a newer preload already committed, must not overwrite what that one stored.
          const commit = async () => {
            if (lruCaches[currency.id]?.cache !== cache || sequence <= run.committed) return;
            run.committed = sequence;
            bridge.hydrate?.(preloaded, currency);
            await saveData(currency, preloaded);
          };
          const step = run.tail.then(commit);
          // A failed save rejects its own caller only; the next commit still runs.
          run.tail = step.catch(() => undefined);
          await step;

          return preloaded;
        },
        () => "",
        { ttl },
      );
      entry = { ttl, request: Math.max(request, entry?.request ?? 0), cache };
      lruCaches[currency.id] = entry;
    }

    return entry.cache();
  };

  return {
    hydrateCurrency,
    prepareCurrency,
  };
}
