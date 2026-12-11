import type { ResponseData, ResponseDataAll } from "./types";

export function flattenV5CurrenciesAll(response: ResponseDataAll): string[] {
  const flattenedAll = [...response.from, ...response.to].reduce<string[]>((acc, curr) => {
    return [...acc, ...curr.supportedCurrencies];
  }, []);

  return Array.from(new Set(flattenedAll));
}

export function flattenV5CurrenciesToAndFrom(data: ResponseData) {
  const supportedCurrencies = data.currencyGroups.flatMap(group => group.supportedCurrencies);
  return Array.from(new Set(supportedCurrencies));
}
