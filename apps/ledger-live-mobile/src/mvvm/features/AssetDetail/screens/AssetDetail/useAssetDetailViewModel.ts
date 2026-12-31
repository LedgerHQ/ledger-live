import { useCallback, useEffect, useMemo, useState } from "react";
import { Linking } from "react-native";
import { useCurrencyById } from "@features/platform-currencies";
import useEnv from "@features/platform-env";
import { useFeature } from "@features/platform-feature-flags";
import { useNavigation, useRoute } from "@react-navigation/native";
import type { CompositeNavigationProp } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import type { BaseNavigatorStackParamList } from "~/components/RootNavigator/types/BaseNavigator";
import type { StackNavigatorProps } from "~/components/RootNavigator/types/helpers";
import { BASE_NAVIGATOR_ID, ScreenName } from "~/const";
import { useDistribution } from "~/actions/general";
import { resolveAssetDetailMarketInfo } from "@ledgerhq/asset-detail";
import {
  resolveAssetMarketInputs,
  resolveDistributionItem,
} from "@ledgerhq/asset-aggregation/assetDistribution/index";
import type { AssetDetailNavigatorParamsList } from "../../types";
import { useAssetActionsAvailability } from "./components/Footer/useFooterViewModel";
import { useAssetCoinOptionsViewModel } from "./components/CoinOptions/useAssetCoinOptionsViewModel";
import { useAssetMarketData } from "./hooks/useAssetMarketData";
import { useAssetNewsPageProperties } from "./hooks/useAssetNewsPageProperties";
import { useShowGeoRestrictionBanner } from "./hooks/useShowGeoRestrictionBanner";
import { useReceiveNetworkLedgerIds } from "./hooks/useReceiveNetworkLedgerIds";
import { isRobinhoodExclusiveAsset } from "./utils/isRobinhoodExclusiveAsset";

type Route = StackNavigatorProps<AssetDetailNavigatorParamsList, ScreenName.AssetDetail>["route"];

type BaseNavigatorNavigation = NativeStackNavigationProp<
  BaseNavigatorStackParamList,
  keyof BaseNavigatorStackParamList,
  typeof BASE_NAVIGATOR_ID
>;

type Navigation = CompositeNavigationProp<
  NativeStackNavigationProp<AssetDetailNavigatorParamsList, ScreenName.AssetDetail>,
  BaseNavigatorNavigation
>;

const ASSET_DETAIL_DEEPLINK_SOURCES = new Set(["deeplink_asset", "deeplink_market"]);

export function useAssetDetailViewModel() {
  const navigation = useNavigation<Navigation>();
  const route = useRoute<Route>();
  const { currencyId, source, marketState } = route.params;

  const hideEmptyTokenAccount = useEnv("HIDE_EMPTY_TOKEN_ACCOUNTS");
  const distribution = useDistribution({
    showEmptyAccounts: true,
    hideEmptyTokenAccount,
  });
  const distributionItem = useMemo(
    () =>
      resolveDistributionItem({
        routeAssetId: currencyId,
        marketState,
        distribution,
      }),
    [currencyId, marketState, distribution],
  );

  const ledgerIdFallback = marketState?.ledgerIds?.[0] ?? currencyId;
  const {
    currency: ledgerCurrencyById,
    loading: isCurrencyLoading,
    error: currencyError,
  } = useCurrencyById(ledgerIdFallback);
  const currency = distributionItem?.currency ?? ledgerCurrencyById;
  const shouldRedirectToMarket =
    ASSET_DETAIL_DEEPLINK_SOURCES.has(source ?? "") &&
    !distribution.isLoading &&
    !isCurrencyLoading &&
    !currencyError &&
    !currency;

  useEffect(() => {
    if (!shouldRedirectToMarket) return;

    const baseNavigation = navigation.getParent<BaseNavigatorNavigation>(BASE_NAVIGATOR_ID);
    if (baseNavigation) {
      baseNavigation.replace(ScreenName.MarketList);
      return;
    }

    navigation.navigate(ScreenName.MarketList);
  }, [navigation, shouldRedirectToMarket]);

  const { marketApiId, knownLedgerIds, knownMarketId } = useMemo(
    () =>
      resolveAssetMarketInputs({
        distributionItem,
        marketState,
        currency,
        fallbackId: currencyId,
      }),
    [distributionItem, marketState, currency, currencyId],
  );

  const isLoading = distribution.isLoading;

  const [isRefreshing, setIsRefreshing] = useState(false);
  const onRefresh = useCallback(() => {
    setIsRefreshing(false);
  }, []);

  const {
    marketId,
    ledgerIds,
    marketCurrency,
    ledgerCurrencyFromDada,
    isLoading: isMarketLoading,
  } = useAssetMarketData({
    marketApiId,
    knownLedgerIds,
    knownMarketId,
  });
  const marketFallback = resolveAssetDetailMarketInfo(marketCurrency);
  const ledgerCurrency = distributionItem?.currency ?? ledgerCurrencyFromDada;
  const isHeaderLoading = !marketFallback && (isMarketLoading || distribution.isLoading);
  const header = {
    ticker: (ledgerCurrency?.ticker ?? marketFallback?.ticker ?? "").toUpperCase(),
    ledgerId:
      ledgerCurrency?.id ??
      marketFallback?.ledgerIds[0] ??
      (isHeaderLoading ? currencyId : undefined),
  };
  // Tokens (e.g. USDT/USDC) collapse to a single ledger id here because CoinGecko
  // does not expose their multi-network list. Expand it from DADA so the receive
  // drawer can offer every network, including ones not held yet. The market ticker
  // is the fallback for not-held assets, where `currency` may be unresolved.
  const receiveLedgerIds = useReceiveNetworkLedgerIds({
    metaCurrencyId: distributionItem?.metaCurrencyId,
    marketApiId,
    ticker: currency?.ticker ?? marketCurrency?.ticker,
    currencyId: currency?.id,
    fallbackLedgerIds: ledgerIds,
  });
  const {
    isBuyAvailable,
    availableOnSwap,
    isCurrencySupported,
    hasAssetAccounts,
    secondaryButton,
  } = useAssetActionsAvailability(currency, receiveLedgerIds);
  const hasFooter = isBuyAvailable || secondaryButton !== null;
  const hideReceiveInBalanceGraph = !isCurrencySupported || hasAssetAccounts;
  const showFallbackBanner = isCurrencySupported && !isBuyAvailable && !availableOnSwap;
  const robinhoodDisclaimer = useFeature("llRobinhoodDisclaimer");
  const isAssetNewsEnabled = useFeature("assetNews")?.enabled === true;
  const hasPositiveBalance = (distributionItem?.amount ?? 0) > 0;
  const showStockDisclaimerBanner =
    !!robinhoodDisclaimer?.enabled &&
    hasPositiveBalance &&
    isRobinhoodExclusiveAsset(receiveLedgerIds);

  const showGeoRestrictionBanner = useShowGeoRestrictionBanner(distributionItem);
  const onOpenGeoRestrictionLink = useCallback((link: string) => {
    void Linking.openURL(link);
  }, []);

  const {
    pageProperties: newsPageProperties,
    onNewsContentChange,
    onAboutContentChange,
  } = useAssetNewsPageProperties({
    assetKey: currency?.id ?? marketId,
    marketId,
    ledgerId: ledgerIds[0],
    isMarketLoading,
  });

  const coinOptions = useAssetCoinOptionsViewModel({
    currency,
    currencyId,
    marketId,
  });

  return {
    currency,
    header,
    distributionItem,
    marketApiId,
    knownLedgerIds,
    knownMarketId,
    source,
    isRefreshing,
    onRefresh,
    hasFooter,
    hideReceiveInBalanceGraph,
    showFallbackBanner,
    showStockDisclaimerBanner,
    showGeoRestrictionBanner,
    onOpenGeoRestrictionLink,
    isAssetNewsEnabled,
    hasPositiveBalance,
    coinOptions,
    isLoading,
    ledgerIds: receiveLedgerIds,
    newsPageProperties,
    onNewsContentChange,
    onAboutContentChange,
    shouldRedirectToMarket,
  };
}
