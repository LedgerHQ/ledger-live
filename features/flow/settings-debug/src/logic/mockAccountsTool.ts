import type { MockAccountsCurrency } from "../model/mockAccountsToolVocabulary";

export function parseTokenIds(text: string): readonly string[] {
  return text
    .split(",")
    .map(tokenId => tokenId.trim().toLowerCase())
    .filter(tokenId => tokenId.length > 0);
}

export function filterMockAccountsCurrencies(
  currencies: readonly MockAccountsCurrency[],
  query: string,
): readonly MockAccountsCurrency[] {
  const needle = query.trim().toLowerCase();
  if (!needle) return currencies;
  return currencies.filter(
    ({ name, ticker }) =>
      name.toLowerCase().includes(needle) || ticker.toLowerCase().includes(needle),
  );
}
