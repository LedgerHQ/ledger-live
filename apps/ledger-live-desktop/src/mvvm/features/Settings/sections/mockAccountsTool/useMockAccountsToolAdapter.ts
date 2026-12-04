import { useCallback, useMemo } from "react";
import type { TokenCurrency } from "@domain/entity-currency-token";
import type { MockAccountsRequest, MockAccountsToolPort } from "@features/flow-settings-debug";
import { selectTopStocks, useStocksData } from "@features/platform-aggregated-assets";
import { listSupportedCurrencies } from "@ledgerhq/live-common/currencies/index";
import { useCurrenciesByMarketcap } from "@ledgerhq/live-common/currencies/hooks";
import { useDispatch } from "LLD/hooks/redux";
import { initAccounts } from "~/renderer/actions/accounts";
import { generateMockAccounts, STABLECOIN_NETWORK_COUNT } from "./generateMockAccounts";

const MAX_STOCK_TOKENS = 20;

function useTopStockTokens() {
  const { data, isLoading } = useStocksData({ product: "lld", version: __APP_VERSION__ });
  const tokens = useMemo(
    () =>
      data
        ? selectTopStocks(data, MAX_STOCK_TOKENS)
            .map(({ ledgerId }) => data.cryptoOrTokenCurrencies[ledgerId])
            .filter((currency): currency is TokenCurrency => currency?.type === "TokenCurrency")
        : [],
    [data],
  );
  return { tokens, isLoading };
}

/** The mock accounts tool's port on desktop, for the Debug section and the legacy Developer page. */
export function useMockAccountsToolAdapter(): MockAccountsToolPort {
  const dispatch = useDispatch();
  const supportedCurrencies = useMemo(() => listSupportedCurrencies(), []);
  const currenciesByMarketcap = useCurrenciesByMarketcap(supportedCurrencies);
  const { tokens: stockTokens, isLoading: isLoadingStocks } = useTopStockTokens();

  const currencies = useMemo(
    () => currenciesByMarketcap.map(({ id, name, ticker }) => ({ id, name, ticker })),
    [currenciesByMarketcap],
  );

  const generate = useCallback(
    async (request: MockAccountsRequest) => {
      try {
        const accounts = await generateMockAccounts(request, supportedCurrencies, stockTokens);
        dispatch(initAccounts(accounts));
        return accounts.length;
      } catch (error) {
        console.warn("Failed to generate mock accounts:", error);
        throw error;
      }
    },
    [dispatch, supportedCurrencies, stockTokens],
  );

  return useMemo(
    () => ({
      currencies,
      stablecoinAccountsCount: STABLECOIN_NETWORK_COUNT,
      stockAccounts: {
        count: new Set(stockTokens.map(({ parentCurrencyId }) => parentCurrencyId)).size,
        isLoading: isLoadingStocks,
      },
      generate,
    }),
    [currencies, stockTokens, isLoadingStocks, generate],
  );
}
