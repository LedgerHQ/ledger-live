import { track } from "@shared/analytics";
import { useCallback } from "react";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import type { StockSuggestion } from "@features/platform-aggregated-assets";
import { ScreenName } from "~/const";
import type { BaseNavigatorStackParamList } from "~/components/RootNavigator/types/BaseNavigator";
import { useAssetDetailNavigation } from "LLM/features/AssetDetail/hooks/useAssetDetailNavigation";
import { useDefaultStocksAssets } from "LLM/hooks/useDefaultStocksAssets";
import { MAX_DISCOVERY_STOCKS } from "LLM/features/WalletAssets/constants";

export interface StocksDiscoverySectionViewModelResult {
  stocks: StockSuggestion[];
  isLoading: boolean;
  isError: boolean;
  onPressExploreAll: () => void;
  onItemPress: (stock: StockSuggestion) => void;
}

export function useStocksDiscoverySectionViewModel(): StocksDiscoverySectionViewModelResult {
  const navigation = useNavigation<NativeStackNavigationProp<BaseNavigatorStackParamList>>();
  const { openFromMarket } = useAssetDetailNavigation();
  const { stocks, isLoading, isError } = useDefaultStocksAssets(true, MAX_DISCOVERY_STOCKS);

  const onPressExploreAll = useCallback(() => {
    track("button_clicked", { button: "explore_all", type: "stocks", page: "Wallet" });
    navigation.navigate(ScreenName.MarketList, { category: "stocks" });
  }, [navigation]);

  const onItemPress = useCallback(
    (stock: StockSuggestion) => {
      track("asset_clicked", {
        asset: stock.name,
        page: "Wallet",
        flow: "asset section",
        category: "stocks",
      });
      openFromMarket({
        marketCurrencyId: stock.navigationId,
        ledgerCurrencyIds: [stock.ledgerId],
        source: "portfolio",
      });
    },
    [openFromMarket],
  );

  return { stocks, isLoading, isError, onPressExploreAll, onItemPress };
}
