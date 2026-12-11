import { useCallback, useMemo } from "react";
import { useNavigate } from "react-router";
import { useTranslation } from "react-i18next";
import { useCategorizedAssetsFromPortfolio } from "LLD/hooks/useCategorizedAssets";
import { useSelector } from "LLD/hooks/redux";
import { counterValueCurrencySelector } from "~/renderer/reducers/settings";
import { useMarketDayChangeByCurrencyId } from "@features/platform-aggregated-assets";
import { useAllCurrencyTrends, type AssetTableItem } from "@features/platform-assets-table";
import { useOnDemandCurrenciesCountervalues } from "~/renderer/hooks/useOnDemandCountervalues";
import { setTrackingSource, track } from "@shared/analytics";
import { buildAssetsPagePath } from "LLD/features/Assets/utils/buildAssetsPagePath";
import {
  ASSETS_PAGE_CATEGORY_STOCKS,
  ASSETS_PRICE_REFRESH_INTERVAL_MS,
  MAX_STOCKS_TO_DISPLAY,
} from "LLD/features/Assets/constants";
import type { AssetSectionData } from "LLD/features/Assets/types";
import {
  PORTFOLIO_ASSET_SECTION_TRACKING_FLOW,
  PORTFOLIO_TRACKING_PAGE_NAME,
} from "LLD/utils/constants";

const TRACKING_SOURCE = "Portfolio";

type PortfolioStocksViewModelResult = {
  isLoading: boolean;
  isError: boolean;
  stocksCount: number;
  section: AssetSectionData;
};

export function usePortfolioStocksViewModel(): PortfolioStocksViewModelResult {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { categorizedAssets, isLoadingStocks, isStocksError } = useCategorizedAssetsFromPortfolio();

  const items = useMemo<AssetTableItem[]>(
    () => categorizedAssets.stocks.map(item => ({ ...item, isPlaceholder: false })),
    [categorizedAssets.stocks],
  );

  const stocksToDisplay = useMemo(() => items.slice(0, MAX_STOCKS_TO_DISPLAY), [items]);

  const counterValueCurrency = useSelector(counterValueCurrencySelector);
  const currencies = useMemo(() => stocksToDisplay.map(i => i.currency), [stocksToDisplay]);
  useOnDemandCurrenciesCountervalues(currencies, counterValueCurrency);

  const currencyIds = useMemo(() => currencies.map(currency => currency.id), [currencies]);
  const marketDayChange = useMarketDayChangeByCurrencyId({
    currencyIds,
    product: "lld",
    version: __APP_VERSION__,
    pollingInterval: ASSETS_PRICE_REFRESH_INTERVAL_MS,
    skipPollingIfUnfocused: true,
  });
  const trends = useAllCurrencyTrends(stocksToDisplay, "day", marketDayChange);
  const itemsWithTrend = useMemo(
    () => stocksToDisplay.map(item => ({ ...item, trend: trends.get(item.currency.id) ?? null })),
    [stocksToDisplay, trends],
  );

  const onNavigate = useCallback(() => {
    track("button_clicked", { button: "asset_list", type: "stocks", page: TRACKING_SOURCE });
    navigate(buildAssetsPagePath(ASSETS_PAGE_CATEGORY_STOCKS));
  }, [navigate]);

  const onItemClick = useCallback(
    (item: AssetTableItem) => {
      track("asset_clicked", {
        asset: item.currency.name,
        page: PORTFOLIO_TRACKING_PAGE_NAME,
        flow: PORTFOLIO_ASSET_SECTION_TRACKING_FLOW,
        category: "stocks",
      });
      setTrackingSource(TRACKING_SOURCE);
      navigate(`/asset/${item.currency.id}`);
    },
    [navigate],
  );

  const section = useMemo<AssetSectionData>(
    () => ({
      sectionId: "stocks",
      title: t("assets.stocks"),
      items: itemsWithTrend,
      totalCount: items.length,
      onNavigate,
      onItemClick,
    }),
    [t, itemsWithTrend, items.length, onNavigate, onItemClick],
  );

  return {
    isLoading: isLoadingStocks,
    isError: isStocksError,
    stocksCount: items.length,
    section,
  };
}
