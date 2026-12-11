import { useCallback, useMemo } from "react";
import { useNavigate } from "react-router";
import { useTranslation } from "react-i18next";
import { useCategorizedAssetsFromPortfolio } from "LLD/hooks/useCategorizedAssets";
import { useAssetsData } from "@features/platform-aggregated-assets";
import { useMarketDayChange } from "LLD/hooks/useMarketDayChange";
import { useUsdToFiatRate } from "@features/platform-market-countervalues";
import type { AssetsViewModelResult } from "../types";
import { useAllCurrencyTrends, type AssetTableItem } from "@features/platform-assets-table";
import { buildPlaceholderAssetItemsFromAssetsData } from "../utils/buildPlaceholderAssetItemsFromAssetsData";
import { useSelector } from "LLD/hooks/redux";
import {
  hasOnboardedDeviceSelector,
  counterValueCurrencySelector,
} from "~/renderer/reducers/settings";
import { useOnDemandCurrenciesCountervalues } from "~/renderer/hooks/useOnDemandCountervalues";
import { useAccountStatus } from "LLD/hooks/useAccountStatus";
import { setTrackingSource, track } from "@shared/analytics";
import {
  ASSETS_PAGE_CATEGORY_CRYPTOS,
  ASSETS_PAGE_CATEGORY_STABLECOINS,
  ASSETS_PRICE_REFRESH_INTERVAL_MS,
  CRYPTOS_SECTION_ID,
  EMPTY_STATE_CRYPTOS,
  EMPTY_STATE_STABLECOINS,
  MAX_ITEM_DISPLAYED,
} from "../constants";
import {
  PORTFOLIO_ASSET_SECTION_TRACKING_FLOW,
  PORTFOLIO_TRACKING_PAGE_NAME,
} from "LLD/utils/constants";
import { buildAssetsPagePath } from "../utils/buildAssetsPagePath";
import { padItems } from "../utils/assetTableHelpers";
import { parseMarketRef, toMarketId } from "@domain/api-aggregated-assets";
import {
  ASSETS_TRACKING_PAGE_NAME,
  CRYPTO_TRACKING_PAGE_NAME,
} from "../../CryptoAddresses/constants";

export function useAssetsViewModel(): AssetsViewModelResult {
  const hasOnboardedDevice = useSelector(hasOnboardedDeviceSelector);
  const { hasAccount } = useAccountStatus();
  const isEmptyState = !hasOnboardedDevice || !hasAccount;

  const { categorizedAssets, isLoadingStablecoinTickers, stablecoinTickers } =
    useCategorizedAssetsFromPortfolio();

  const needsPadding =
    isEmptyState ||
    categorizedAssets.cryptos.length < EMPTY_STATE_CRYPTOS ||
    categorizedAssets.stablecoins.length < EMPTY_STATE_STABLECOINS;

  const counterValueCurrency = useSelector(counterValueCurrencySelector);
  const { status: rateStatus, rate } = useUsdToFiatRate(counterValueCurrency.ticker);

  const { data: assetsData, isLoading: isLoadingAssetsData } = useAssetsData({
    product: "lld",
    version: __APP_VERSION__,
    pollingInterval: ASSETS_PRICE_REFRESH_INTERVAL_MS,
    skipPollingIfUnfocused: true,
  });

  const usdPriceById = useMemo(() => {
    const map = new Map<string, number>();
    if (!assetsData?.markets) return map;
    for (const [currencyId, market] of Object.entries(assetsData.markets)) {
      if (market?.price != null) map.set(currencyId, market.price);
    }
    return map;
  }, [assetsData]);

  const getMarketPrice = useCallback(
    (currencyId: string): number | undefined => {
      if (rateStatus !== "ready" || rate == null) return undefined;
      const usd = usdPriceById.get(currencyId);
      return usd != null ? usd * rate : undefined;
    },
    [rateStatus, rate, usdPriceById],
  );

  const navigate = useNavigate();
  const { t } = useTranslation();

  const onNavigateToCryptos = useCallback(() => {
    track("button_clicked", {
      button: "asset_list",
      type: "crypto",
      page: CRYPTO_TRACKING_PAGE_NAME,
    });
    navigate(buildAssetsPagePath(ASSETS_PAGE_CATEGORY_CRYPTOS));
  }, [navigate]);

  const onNavigateToCryptoAssets = useCallback(() => {
    track("button_clicked", {
      button: "asset_list",
      type: "stable",
      page: ASSETS_TRACKING_PAGE_NAME,
    });
    navigate(buildAssetsPagePath(ASSETS_PAGE_CATEGORY_STABLECOINS));
  }, [navigate]);

  const openItem = useCallback(
    (item: AssetTableItem, category: "crypto" | "stable") => {
      track("asset_clicked", {
        asset: item.currency.name,
        page: PORTFOLIO_TRACKING_PAGE_NAME,
        flow: PORTFOLIO_ASSET_SECTION_TRACKING_FLOW,
        category,
      });
      setTrackingSource("asset allocation");
      const rawId = item.marketId ?? item.currency.id;
      navigate(
        item.isPlaceholder
          ? `/asset/${encodeURIComponent(toMarketId(parseMarketRef(rawId)))}`
          : `/asset/${item.currency.id}`,
      );
    },
    [navigate],
  );

  const onCryptoItemClick = useCallback(
    (item: AssetTableItem) => openItem(item, "crypto"),
    [openItem],
  );
  const onStablecoinItemClick = useCallback(
    (item: AssetTableItem) => openItem(item, "stable"),
    [openItem],
  );

  const resolvedDefaults = useMemo(
    () =>
      assetsData
        ? buildPlaceholderAssetItemsFromAssetsData(assetsData, stablecoinTickers)
        : { cryptos: [], stablecoins: [] },
    [assetsData, stablecoinTickers],
  );

  const { paddedCryptos, paddedStablecoins } = useMemo(() => {
    const toRealItems = (items: typeof categorizedAssets.cryptos): AssetTableItem[] =>
      isEmptyState
        ? []
        : items.slice(0, MAX_ITEM_DISPLAYED).map(item => ({ ...item, isPlaceholder: false }));

    return {
      paddedCryptos: padItems(
        toRealItems(categorizedAssets.cryptos),
        resolvedDefaults.cryptos,
        EMPTY_STATE_CRYPTOS,
      ),
      paddedStablecoins: padItems(
        toRealItems(categorizedAssets.stablecoins),
        resolvedDefaults.stablecoins,
        EMPTY_STATE_STABLECOINS,
      ),
    };
  }, [isEmptyState, categorizedAssets, resolvedDefaults]);

  const allItems = useMemo(
    () => [...paddedCryptos, ...paddedStablecoins],
    [paddedCryptos, paddedStablecoins],
  );

  const nonPlaceholderCurrencies = useMemo(
    () => allItems.filter(i => !i.isPlaceholder).map(i => i.currency),
    [allItems],
  );
  useOnDemandCurrenciesCountervalues(nonPlaceholderCurrencies, counterValueCurrency);

  const { byLedgerId: marketDayChange } = useMarketDayChange();
  const trends = useAllCurrencyTrends(allItems, "day", marketDayChange, "market");

  const cryptosWithTrend = useMemo(
    () =>
      paddedCryptos.map(item => ({
        ...item,
        trend: trends.get(item.currency.id) ?? null,
        marketPrice: getMarketPrice(item.currency.id),
      })),
    [paddedCryptos, trends, getMarketPrice],
  );

  const stablecoinsWithTrend = useMemo(
    () =>
      paddedStablecoins.map(item => ({
        ...item,
        trend: trends.get(item.currency.id) ?? null,
        marketPrice: getMarketPrice(item.currency.id),
      })),
    [paddedStablecoins, trends, getMarketPrice],
  );

  const sections = useMemo(
    () => [
      {
        sectionId: CRYPTOS_SECTION_ID,
        title: t("assets.cryptos"),
        items: cryptosWithTrend,
        totalCount: isEmptyState ? paddedCryptos.length : categorizedAssets.cryptos.length,
        onNavigate: onNavigateToCryptos,
        onItemClick: onCryptoItemClick,
      },
      {
        sectionId: "stablecoins",
        title: t("assets.stablecoins"),
        items: stablecoinsWithTrend,
        totalCount: isEmptyState ? paddedStablecoins.length : categorizedAssets.stablecoins.length,
        onNavigate: onNavigateToCryptoAssets,
        onItemClick: onStablecoinItemClick,
      },
    ],
    [
      isEmptyState,
      categorizedAssets,
      paddedCryptos,
      paddedStablecoins,
      cryptosWithTrend,
      stablecoinsWithTrend,
      onNavigateToCryptoAssets,
      onNavigateToCryptos,
      onCryptoItemClick,
      onStablecoinItemClick,
      t,
    ],
  );

  return {
    isLoading: needsPadding
      ? isLoadingAssetsData ||
        isLoadingStablecoinTickers ||
        (!!assetsData && rateStatus === "loading")
      : isLoadingStablecoinTickers,
    sections,
  };
}
