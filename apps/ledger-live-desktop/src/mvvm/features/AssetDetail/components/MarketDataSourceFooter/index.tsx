import React from "react";
import { useMarketDataSourceFooterViewModel } from "./useMarketDataSourceFooterViewModel";
import { MarketDataSourceFooterView } from "./MarketDataSourceFooterView";

export function MarketDataSourceFooter() {
  const { show } = useMarketDataSourceFooterViewModel();

  if (!show) return null;

  return <MarketDataSourceFooterView />;
}
