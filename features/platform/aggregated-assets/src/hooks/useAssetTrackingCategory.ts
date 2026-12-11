import { useCallback } from "react";
import type { WalletApp } from "@domain/api-aggregated-assets";
import {
  getAssetTrackingCategory,
  type AssetTrackingCategory,
  type CategorizableAsset,
} from "../assetTrackingCategory";
import { useStablecoinTickers } from "./useStablecoinTickers";
import { useStockAssetIds } from "./useStockAssetIds";

/** Returns `undefined` while the category metadata is loading or failed, rather than a wrong `crypto`. */
export function useAssetTrackingCategory(product: WalletApp, version: string) {
  const {
    tickers,
    isLoading: isLoadingTickers,
    isError: isTickersError,
  } = useStablecoinTickers(product, version);
  const { ids, isLoading: isLoadingIds, isError: isIdsError } = useStockAssetIds(product, version);
  const isReady = !isLoadingTickers && !isTickersError && !isLoadingIds && !isIdsError;

  return useCallback(
    (asset: CategorizableAsset): AssetTrackingCategory | undefined =>
      isReady ? getAssetTrackingCategory(asset, tickers, ids) : undefined,
    [isReady, tickers, ids],
  );
}
