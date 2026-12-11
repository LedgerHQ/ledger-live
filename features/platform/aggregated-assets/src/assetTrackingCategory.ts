export type AssetTrackingCategory = "crypto" | "stable" | "stocks";

export type CategorizableAsset = {
  readonly ticker: string;
  readonly ledgerIds?: readonly string[];
};

export function getAssetTrackingCategory(
  asset: CategorizableAsset,
  stablecoinTickers: ReadonlySet<string>,
  stockAssetIds: ReadonlySet<string>,
): AssetTrackingCategory {
  if (asset.ledgerIds?.some(id => stockAssetIds.has(id))) return "stocks";
  if (stablecoinTickers.has(asset.ticker.toUpperCase())) return "stable";
  return "crypto";
}
