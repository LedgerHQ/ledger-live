import type { InfiniteData } from "@reduxjs/toolkit/query/react";
import type { TokensDataWithPagination, PageParam } from "@domain/api-currency-token";
import { cryptoAssetsApi } from "@domain/api-currency-token";
import { getCryptoAssetsStore } from "@ledgerhq/ledger-wallet-framework/cryptoAssetsStore";
import { promiseAllBatched } from "@ledgerhq/live-promise";
import { listSupportedCurrencies } from "../../currencies";
import { currencyToWalletAPICurrency } from "../converters";
import { isWalletAPISupportedCurrency } from "../helpers";
import type { WalletAPICurrency } from "../types";
import type { HandlerDeps } from "./types";

/**
 * Max parallel CAL token lookups in the `currency.list` handler.
 *
 * CAL exposes no bulk id endpoint - verified: `?id=a,b,c` returns an empty array with
 * no error and `?id=a&id=b` is rejected 400 - so a live app asking for hundreds of
 * tokens means hundreds of requests. The Buy screen currently asks for 736 of them.
 *
 * The bound exists for correctness. Unbounded, the connection pool is exhausted and a
 * large share of the lookups fail; a failed lookup returns null and is dropped silently
 * below, so unbounded fan-out yields a quietly incomplete currency list. Measured with
 * the real ids against the real CAL API: unbounded = 75.6s with 251 of 627 failing;
 * bounded = none failing.
 *
 * It is NOT a way to make the call fast, and raising it makes things worse. Measured
 * on an Android emulator with the same 624 lookups:
 *
 *   bound 10 -> 67.5s, mean 747ms per request,  9.24 req/s
 *   bound 25 -> 88.8s, mean 2369ms per request, 7.03 req/s
 *
 * The pipe is throughput-limited, not latency-limited: the extra concurrency bought
 * nothing but queueing and cost 24% of the throughput. Whatever the ceiling is, more
 * parallelism does not raise it. The only lever that moves this number is asking for
 * fewer tokens - see QAA-1497.
 */
export const TOKEN_LOOKUP_CONCURRENCY = 10;

export function createCurrencyListHandler(
  getDeps: () => Pick<HandlerDeps, "manifest" | "deactivatedCurrencyIds" | "dispatch">,
) {
  return async ({ currencyIds }: { currencyIds?: string[] }) => {
    const { manifest, deactivatedCurrencyIds, dispatch } = getDeps();

    const manifestCurrencyIds = manifest.currencies === "*" ? ["**"] : manifest.currencies;

    const queryCurrencyIdsSet = currencyIds ? new Set(currencyIds) : undefined;
    let effectiveCurrencyIds = manifestCurrencyIds;

    if (queryCurrencyIdsSet) {
      effectiveCurrencyIds = manifestCurrencyIds.flatMap(manifestId => {
        if (manifestId === "**") {
          return [...queryCurrencyIdsSet];
        } else if (manifestId.endsWith("/**")) {
          const family = manifestId.slice(0, -3);
          return [...queryCurrencyIdsSet].filter(qId => qId.startsWith(`${family}/`));
        } else if (queryCurrencyIdsSet.has(manifestId)) {
          return [manifestId];
        }
        return [];
      });
    }

    const includeAllCurrencies = effectiveCurrencyIds.includes("**");
    const specificCurrencies = new Set<string>();
    const tokenFamilies = new Set<string>();
    const specificTokenIds = new Set<string>();

    for (const id of effectiveCurrencyIds) {
      if (id === "**") {
        continue;
      } else if (id.endsWith("/**")) {
        const family = id.slice(0, -3);
        tokenFamilies.add(family);
        specificCurrencies.add(family);
      } else if (id.includes("/")) {
        specificTokenIds.add(id);
      } else {
        specificCurrencies.add(id);
      }
    }

    const allCurrencies = listSupportedCurrencies().reduce<WalletAPICurrency[]>((acc, c) => {
      if (isWalletAPISupportedCurrency(c) && !deactivatedCurrencyIds.has(c.id))
        acc.push(currencyToWalletAPICurrency(c));
      return acc;
    }, []);

    let includedCurrencies: WalletAPICurrency[] = [];
    if (includeAllCurrencies) {
      includedCurrencies = allCurrencies;
    } else {
      includedCurrencies = allCurrencies.filter(c => specificCurrencies.has(c.id));
    }

    const specificTokens: WalletAPICurrency[] = [];
    if (specificTokenIds.size > 0) {
      const resolvedTokens = await promiseAllBatched(
        TOKEN_LOOKUP_CONCURRENCY,
        [...specificTokenIds],
        async tokenId => {
          try {
            const token = await getCryptoAssetsStore().findTokenById(tokenId);
            return token ? currencyToWalletAPICurrency(token) : null;
          } catch {
            return null;
          }
        },
      );
      specificTokens.push(...resolvedTokens.filter((t): t is WalletAPICurrency => t !== null));
    }

    const familiesToFetch = new Set<string>();
    if (includeAllCurrencies) {
      allCurrencies.forEach(c => {
        if (c.type === "CryptoCurrency") familiesToFetch.add(c.family);
      });
    } else if (tokenFamilies.size > 0) {
      tokenFamilies.forEach(family => familiesToFetch.add(family));
    }

    const fetchAllPagesForFamily = async (family: string) => {
      const args = { networkFamily: family, pageSize: 1000 };
      let hasNextPage = true;
      let data: InfiniteData<TokensDataWithPagination, PageParam> | undefined;

      while (hasNextPage) {
        const querySub = dispatch(
          cryptoAssetsApi.endpoints.getTokensData.initiate(
            args,
            data ? { direction: "forward" } : undefined,
          ),
        );

        try {
          const result = await querySub;
          data = result.data;
          hasNextPage = result.hasNextPage;
          if (result.error) throw result.error;
        } finally {
          querySub.unsubscribe();
        }
      }

      return (data?.pages ?? []).flatMap(p => p.tokens);
    };

    const tokensByFamily = await Promise.all(
      [...familiesToFetch].map(f => fetchAllPagesForFamily(f)),
    );

    const result = tokensByFamily.reduce<WalletAPICurrency[]>(
      (acc, tokens) => [...acc, ...tokens.map(t => currencyToWalletAPICurrency(t))],
      [...includedCurrencies, ...specificTokens],
    );

    return result;
  };
}
