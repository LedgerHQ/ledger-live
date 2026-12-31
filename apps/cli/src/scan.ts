import { Observable, defer } from "rxjs";
import { skip, take, mergeMap, map, filter } from "rxjs/operators";
import type { Account, SyncConfig } from "@ledgerhq/types-live";
import type { CryptoCurrency } from "@domain/entity-currency-crypto";
import { findCryptoCurrencyByKeyword } from "@domain/entity-currency-crypto";
import { asDerivationMode } from "@ledgerhq/ledger-wallet-framework/derivation";
import { getCurrencyBridge } from "@ledgerhq/live-common/bridge/index";
import { makeBridgeCacheSystem } from "@ledgerhq/live-common/bridge/cache";

export type CurrencyCommonOpts = Partial<{
  currency: string;
}>;
export const currencyOpt = {
  name: "currency",
  alias: "c",
  type: String,
  desc: "Currency name or ticker",
};
export const indexOpt = {
  name: "index",
  alias: "i",
  type: Number,
  desc: "select the account by index",
};
export const schemeOpt = {
  name: "scheme",
  alias: "s",
  type: String,
  desc: "if provided, filter the derivation path that are scanned by a given sceme. Providing '' empty string will only use the default standard derivation scheme.",
};

const localCache: Record<string, unknown> = {};
const cache = makeBridgeCacheSystem({
  saveData(c, d) {
    localCache[c.id] = d;
    return Promise.resolve();
  },

  getData(c) {
    return Promise.resolve(localCache[c.id]);
  },
});

export function findCurrency(keyword: string | undefined): CryptoCurrency | null | undefined {
  return keyword ? findCryptoCurrencyByKeyword(keyword) : undefined;
}

export type ScanCommonOpts = CurrencyCommonOpts &
  Partial<{
    scheme: string;
    index: number;
  }>;

export function scan({ currency: keyword, scheme, index }: ScanCommonOpts): Observable<Account> {
  const syncConfig: SyncConfig = {
    paginationConfig: {
      operations: undefined,
    },
  };

  return defer(async () => {
    const currency = findCurrency(keyword);
    if (!currency) throw new Error("--currency is required");
    await cache.prepareCurrency(currency);
    const bridge = await getCurrencyBridge(currency);
    return { bridge, currency };
  }).pipe(
    mergeMap(({ bridge, currency }) =>
      bridge.scanAccounts({
        currency,
        deviceId: "",
        scheme: scheme && asDerivationMode(scheme),
        syncConfig,
      }),
    ),
    filter(e => e.type === "discovered"),
    map(e => e.account),
    skip(index || 0),
    take(index !== undefined ? 1 : Infinity),
  );
}
