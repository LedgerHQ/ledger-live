export type PerpsAsset = Readonly<{
  /** DADA primary currency id of the asset, the one both asset pages resolve for it. */
  id: string;
  ticker: string;
  maxLeverage: number;
  inGlobalSearch: boolean;
}>;

// TEMPORARY: hardcoded until an API provides the perps markets and their max leverage.
export const PERPS_ASSETS: readonly PerpsAsset[] = [
  { id: "bitcoin", ticker: "BTC", maxLeverage: 40, inGlobalSearch: true },
  { id: "ethereum", ticker: "ETH", maxLeverage: 25, inGlobalSearch: true },
  { id: "solana", ticker: "SOL", maxLeverage: 20, inGlobalSearch: false },
  { id: "ripple", ticker: "XRP", maxLeverage: 20, inGlobalSearch: false },
  { id: "zcash", ticker: "ZEC", maxLeverage: 10, inGlobalSearch: false },
  { id: "hyperevm", ticker: "HYPE", maxLeverage: 10, inGlobalSearch: false },
];

export function findPerpsAssetByCurrencyId(currencyId: string | undefined): PerpsAsset | undefined {
  if (!currencyId) return undefined;
  return PERPS_ASSETS.find(asset => asset.id === currencyId);
}

export function getGlobalSearchPerpsAssets(): readonly PerpsAsset[] {
  return PERPS_ASSETS.filter(asset => asset.inGlobalSearch);
}
