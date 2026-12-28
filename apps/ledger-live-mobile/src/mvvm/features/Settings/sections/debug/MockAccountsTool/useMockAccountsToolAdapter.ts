import { useCallback, useMemo } from "react";
import type { TokenCurrency } from "@domain/entity-currency-token";
import type { MockAccountsRequest, MockAccountsToolPort } from "@features/flow-settings-debug";
import { selectTopStocks, useStocksData } from "@features/platform-aggregated-assets";
import { useCurrenciesByMarketcap } from "@ledgerhq/live-common/currencies/hooks";
import { listSupportedCurrencies } from "@ledgerhq/live-common/currencies/index";
import { appVersion } from "LLM/utils/appVersion";
import { replaceAccounts } from "~/actions/accounts";
import { reboot } from "~/actions/appstate";
import { useDispatch, useStore } from "~/context/hooks";
import { saveAccounts } from "~/db";
import { exportSelector } from "~/reducers/accounts";
import { generateMockAccounts, STABLECOIN_NETWORK_COUNT } from "./generateMockAccounts";

const MAX_STOCK_TOKENS = 20;

function useTopStockTokens() {
  const { data, isLoading } = useStocksData({ product: "llm", version: appVersion });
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

export function useMockAccountsToolAdapter(): MockAccountsToolPort {
  const dispatch = useDispatch();
  const store = useStore();
  const supportedCurrencies = useMemo(() => listSupportedCurrencies(), []);
  const currenciesByMarketcap = useCurrenciesByMarketcap(supportedCurrencies);
  const { tokens: stockTokens, isLoading: isLoadingStocks } = useTopStockTokens();

  const currencies = useMemo(
    () => currenciesByMarketcap.map(({ id, name, ticker }) => ({ id, name, ticker })),
    [currenciesByMarketcap],
  );

  const generate = useCallback(
    async (request: MockAccountsRequest) => {
      const accounts = await generateMockAccounts(request, supportedCurrencies, stockTokens);
      dispatch(replaceAccounts(accounts));
      await saveAccounts(await exportSelector(store.getState()));
      dispatch(reboot());
      return accounts.length;
    },
    [dispatch, store, supportedCurrencies, stockTokens],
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
