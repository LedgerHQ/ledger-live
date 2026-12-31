import { TrackScreen } from "@shared/analytics-react";
import React, { useMemo } from "react";
import { RefreshControl, ScrollView } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Box } from "@ledgerhq/lumen-ui-rnative";
import type { LumenViewStyle } from "@ledgerhq/lumen-ui-rnative/styles";
import type { DistributionItem } from "@ledgerhq/types-live";
import type { AssetDetailAboutContent } from "@features/flow-asset-detail-about";
import type { AssetDetailNewsContent } from "@features/flow-asset-detail-news";
import type { AssetDetailCurrencyProps } from "LLM/features/AssetDetail/types";
import { TransferDrawer } from "LLM/features/QuickActions";
import { AssetDetailBorrowCta } from "LLM/features/Borrow/components/AssetDetailBorrowCta";
import { ASSET_DETAIL_TEST_IDS } from "../../testIds";
import { BalanceGraph } from "./components/BalanceGraph";
import { BalanceDetails } from "./components/BalanceDetails";
import { Addresses } from "./components/Addresses";
import { Transactions } from "./components/Transactions";
import { Footer } from "./components/Footer";
import { FallbackBanner } from "./components/FallbackBanner";
import { GeoRestrictionBanner } from "./components/GeoRestrictionBanner";
import { StockDisclaimerBanner } from "./components/StockDisclaimerBanner";
import { HiddenAssetBanner } from "./components/HiddenAssetBanner";
import { MarketData } from "./components/MarketData";
import { MarketDataSource } from "./components/MarketDataSource";
import { AssetInfoSections } from "./components/AssetInfoSections";
import { AssetDetailPerpsCta } from "./components/AssetDetailPerpsCta";
import { CTAS_HEIGHT } from "./utils/constants";
import { AssetCoinOptionsSheetView } from "./components/CoinOptions/AssetCoinOptionsSheetView";
import type { AssetCoinOptionsViewModel } from "./components/CoinOptions/useAssetCoinOptionsViewModel";

type Props = Readonly<{
  currency: AssetDetailCurrencyProps;
  header: Readonly<{ ledgerId?: string }>;
  distributionItem: DistributionItem | undefined;
  marketApiId?: string;
  knownLedgerIds?: readonly string[];
  knownMarketId?: string;
  source?: string;
  isRefreshing: boolean;
  onRefresh: () => void;
  hasFooter: boolean;
  hideReceiveInBalanceGraph: boolean;
  showFallbackBanner: boolean;
  showStockDisclaimerBanner: boolean;
  showGeoRestrictionBanner: boolean;
  onOpenGeoRestrictionLink: (link: string) => void;
  isAssetNewsEnabled: boolean;
  hasPositiveBalance: boolean;
  coinOptions: AssetCoinOptionsViewModel;
  isLoading: boolean;
  ledgerIds: string[];
  newsPageProperties?: Record<string, boolean | number>;
  onNewsContentChange: (content: AssetDetailNewsContent) => void;
  onAboutContentChange: (content: AssetDetailAboutContent) => void;
}>;

export function AssetDetailView({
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
  ledgerIds,
  newsPageProperties,
  onNewsContentChange,
  onAboutContentChange,
}: Props) {
  const { bottom } = useSafeAreaInsets();
  const scrollPaddingBottom = useMemo(
    () => (hasFooter ? CTAS_HEIGHT + bottom : bottom),
    [hasFooter, bottom],
  );

  return (
    <Box testID={ASSET_DETAIL_TEST_IDS.screen} lx={screenStyle}>
      {!isLoading && newsPageProperties !== undefined && (
        <TrackScreen
          category="Asset"
          currency={currency?.name}
          source={source}
          assetWithFunds={hasPositiveBalance}
          {...newsPageProperties}
        />
      )}
      <ScrollView
        testID={ASSET_DETAIL_TEST_IDS.scrollView(currency?.id ?? "")}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: scrollPaddingBottom }}
        refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={onRefresh} />}
      >
        <Box lx={contentStyle}>
          <HiddenAssetBanner show={coinOptions.isHidden} onShowAsset={coinOptions.onShowAsset} />
          <BalanceGraph
            currency={currency}
            distributionItem={distributionItem}
            marketApiId={marketApiId}
            knownLedgerIds={knownLedgerIds}
            knownMarketId={knownMarketId}
            hideReceive={hideReceiveInBalanceGraph}
            ledgerIds={ledgerIds}
          />
          <BalanceDetails
            currency={currency}
            distributionItem={distributionItem}
            isLoading={isLoading}
            ledgerIds={ledgerIds}
          />
          <AssetDetailBorrowCta distributionItem={distributionItem} trackingPage="Asset Detail" />
          <AssetDetailPerpsCta currencyId={header.ledgerId} trackingPage="Asset" />
          <GeoRestrictionBanner
            show={showGeoRestrictionBanner}
            onOpenLink={onOpenGeoRestrictionLink}
          />
          <StockDisclaimerBanner show={showStockDisclaimerBanner} />
          <Addresses
            currency={currency}
            distributionItem={distributionItem}
            isLoading={isLoading}
            ledgerIds={ledgerIds}
          />
          <MarketData
            currency={currency}
            marketApiId={marketApiId}
            knownLedgerIds={knownLedgerIds}
            knownMarketId={knownMarketId}
            showSourceNote={!isAssetNewsEnabled}
          />
          <Transactions
            currency={currency}
            distributionItem={distributionItem}
            isLoading={isLoading}
          />
          <AssetInfoSections
            key={[marketApiId, knownMarketId, ...(knownLedgerIds ?? [])].join("|")}
            marketApiId={marketApiId}
            knownLedgerIds={knownLedgerIds}
            knownMarketId={knownMarketId}
            onNewsContentChange={onNewsContentChange}
            onAboutContentChange={onAboutContentChange}
          />
          <FallbackBanner show={showFallbackBanner} />
          {isAssetNewsEnabled && <MarketDataSource />}
        </Box>
      </ScrollView>
      <Footer currency={currency} ledgerIds={ledgerIds} />
      <TransferDrawer />
      <AssetCoinOptionsSheetView
        isOpen={coinOptions.isCoinOptionsSheetOpen}
        onClose={coinOptions.closeCoinOptions}
        isHidden={coinOptions.isHidden}
        isStarred={coinOptions.isStarred}
        onToggleFavourite={coinOptions.onToggleFavourite}
        onToggleHideFromPortfolio={coinOptions.onToggleHideFromPortfolio}
      />
    </Box>
  );
}

const screenStyle: LumenViewStyle = {
  flex: 1,
};

const contentStyle: LumenViewStyle = {
  padding: "s16",
  gap: "s24",
};
