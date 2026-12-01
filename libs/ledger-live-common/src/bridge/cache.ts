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

  const lruCaches: Record<string, { ttl: number; cache: () => Promise<unknown> }> = {};

  const prepareCurrency = async (
    currency: CryptoCurrency,
    { forceUpdate }: { forceUpdate: boolean } = { forceUpdate: false },
  ) => {
    const bridge = await getCurrencyBridge(currency);
    const { preloadMaxAge } = {
      ...defaultCacheStrategy,
      ...(bridge.getPreloadStrategy && (await bridge.getPreloadStrategy(currency))),
    };
    let entry = lruCaches[currency.id];

    if (!entry || entry.ttl !== preloadMaxAge || forceUpdate) {
      const cache = makeLRUCache(
        async () => {
          if (!bridge.preload) return undefined;
          const preloaded = await bridge.preload(currency);

          // A preload outlived by a cache with a newer max age must not overwrite what the
          // newer one stored.
          if (preloaded && lruCaches[currency.id]?.cache === cache) {
            bridge.hydrate?.(preloaded, currency);
            await saveData(currency, preloaded);
          }

          return preloaded;
        },
        () => "",
        {
          ttl: preloadMaxAge,
        },
      );
      entry = { ttl: preloadMaxAge, cache };
      lruCaches[currency.id] = entry;
    }

    return entry.cache();
  };

  return {
    hydrateCurrency,
    prepareCurrency,
  };
}
