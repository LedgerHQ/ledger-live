import type { SwapCurrenciesAllResponse, SwapCurrenciesResponse } from "./types";

export function flattenV5CurrenciesAll(response: SwapCurrenciesAllResponse): string[] {
  const supportedCurrencies = [...response.from, ...response.to].flatMap(
    group => group.supportedCurrencies,
  );
  return Array.from(new Set(supportedCurrencies));
}

export function flattenV5CurrenciesToAndFrom(data: SwapCurrenciesResponse) {
  const supportedCurrencies = data.currencyGroups.flatMap(group => group.supportedCurrencies);
  return Array.from(new Set(supportedCurrencies));
}
