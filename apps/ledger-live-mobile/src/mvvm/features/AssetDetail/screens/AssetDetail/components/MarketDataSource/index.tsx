import React from "react";
import { useMarketDataSourceViewModel } from "./useMarketDataSourceViewModel";
import { MarketDataSourceView } from "./MarketDataSourceView";

export function MarketDataSource() {
  const { show } = useMarketDataSourceViewModel();

  if (!show) return null;

  return <MarketDataSourceView />;
}
