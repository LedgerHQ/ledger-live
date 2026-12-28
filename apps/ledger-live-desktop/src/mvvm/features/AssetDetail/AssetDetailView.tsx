import React from "react";
import { CryptoIcon } from "@ledgerhq/crypto-icons";
import { AssetDetailAbout, type AssetDetailAboutContent } from "@features/flow-asset-detail-about";
import { AssetDetailNews, type AssetDetailNewsContent } from "@features/flow-asset-detail-news";
import { getValidCryptoIconSize } from "~/renderer/utils/cryptoIconSize";
import { AssetDetailBorrowCta } from "LLD/features/Borrow/components/AssetDetailBorrowCta";
import { ASSET_DETAIL_TRACKING_PAGE_NAME } from "./constants";
import { AssetDetailPerpsCta } from "./components/AssetDetailPerpsCta";
import { AssetHeader } from "./components/AssetHeader";
import { ActionBar } from "./components/ActionBar";
import { ChartSection } from "./components/ChartSection";
import { FallbackBanner } from "./components/FallbackBanner";
import { GeoRestrictionBanner } from "./components/GeoRestrictionBanner";
import { RobinhoodDisclaimerBanner } from "./components/RobinhoodDisclaimerBanner";
import { HiddenBanner } from "./components/HiddenBanner";
import { resolveRampLedgerIds } from "./utils/resolveRampLedgerIds";
import { MarketPriceSection } from "./components/MarketPriceSection";
import { AddressListSection } from "./components/AddressList";
import { MarketDataSection } from "./components/MarketDataSection";
import { MarketDataSourceFooter } from "./components/MarketDataSourceFooter";
import { MetricsRowSection } from "./components/MetricsRowSection";
import { TotalBalance } from "./components/TotalBalance";
import { TransactionsSection } from "./components/TransactionsSection";
import type { AssetDetailReady } from "./types";
import { resolveAssetDetailSectionLoading } from "./utils/resolveAssetDetailSectionLoading";

type AssetDetailViewProps = Readonly<{
  viewModel: AssetDetailReady;
  isAssetNewsEnabled: boolean;
  onNewsContentChange: (content: AssetDetailNewsContent) => void;
  onAboutContentChange: (content: AssetDetailAboutContent) => void;
}>;

export function AssetDetailView({
  viewModel,
  isAssetNewsEnabled,
  onNewsContentChange,
  onAboutContentChange,
}: AssetDetailViewProps) {
  const {
    distributionItem,
    marketData,
    displayTicker,
    ledgerId,
    ledgerIds,
    ledgerCurrency,
    isDistributionLoading,
    selectedRange,
    onRangeChange,
  } = viewModel;

  const { isLoading: isMarketLoading, marketCurrencyData } = marketData;
  const hasDistributionItem = distributionItem != null;
  const hasPortfolioAccounts = (distributionItem?.accounts.length ?? 0) > 0;
  const portfolioSectionLoading = resolveAssetDetailSectionLoading(
    isDistributionLoading,
    isMarketLoading,
    hasDistributionItem,
  );
  const showPortfolioSections = portfolioSectionLoading || hasPortfolioAccounts;
  const showMarketDataSection =
    marketCurrencyData != null || isDistributionLoading || isMarketLoading;
  const fallbackLedgerIds = resolveRampLedgerIds({
    ledgerIds,
    marketCurrencyData,
    distributionItem,
    ledgerCurrency,
  });

  return (
    <div className="flex w-full shrink-0 flex-col gap-24 pb-32">
      <AssetHeader
        assetTicker={displayTicker}
        icon={
          ledgerId && (
            <CryptoIcon
              ledgerId={ledgerId}
              ticker={displayTicker}
              size={getValidCryptoIconSize(24)}
            />
          )
        }
        distributionItem={distributionItem}
        marketData={marketData}
        ledgerCurrency={ledgerCurrency}
      />

      {ledgerCurrency && <HiddenBanner currency={ledgerCurrency} />}

      <MarketPriceSection
        distributionItem={distributionItem}
        ledgerId={ledgerId}
        marketData={marketData}
        isDistributionLoading={isDistributionLoading}
        selectedRange={selectedRange}
      />

      <ActionBar
        distributionItem={distributionItem}
        ledgerCurrency={ledgerCurrency}
        ledgerIds={ledgerIds}
        marketCurrencyData={marketCurrencyData}
        tickerHint={displayTicker}
        isDistributionLoading={isDistributionLoading}
        isMarketLoading={isMarketLoading}
      />

      <ChartSection
        marketData={marketData}
        ledgerId={ledgerId}
        currencyId={ledgerCurrency?.id}
        isDistributionLoading={isDistributionLoading}
        selectedRange={selectedRange}
        onRangeChange={onRangeChange}
        distributionItem={distributionItem}
      />

      <div className="flex flex-col gap-32">
        {showPortfolioSections && (
          <TotalBalance distributionItem={distributionItem} isLoading={portfolioSectionLoading} />
        )}

        <GeoRestrictionBanner distributionItem={distributionItem} />

        <RobinhoodDisclaimerBanner distributionItem={distributionItem} />

        <MetricsRowSection
          distributionItem={distributionItem}
          ledgerCurrency={ledgerCurrency}
          isDistributionLoading={isDistributionLoading}
          isMarketLoading={isMarketLoading}
        />

        <AssetDetailBorrowCta
          distributionItem={distributionItem}
          trackingPage={ASSET_DETAIL_TRACKING_PAGE_NAME}
        />

        <AssetDetailPerpsCta currencyId={ledgerId} trackingPage={ASSET_DETAIL_TRACKING_PAGE_NAME} />

        {showPortfolioSections && (
          <AddressListSection
            distributionItem={distributionItem}
            isLoading={portfolioSectionLoading}
          />
        )}

        {showMarketDataSection && (
          <MarketDataSection
            marketData={marketData}
            isDistributionLoading={isDistributionLoading}
            ledgerCurrencyId={ledgerCurrency?.id ?? ledgerId}
          />
        )}

        <FallbackBanner
          ledgerIds={fallbackLedgerIds}
          showSkeleton={isDistributionLoading || isMarketLoading}
        />

        <TransactionsSection
          distributionItem={distributionItem}
          isLoading={portfolioSectionLoading}
        />

        <AssetDetailNews
          marketId={marketData.marketId}
          currencyId={ledgerId}
          onContentChange={onNewsContentChange}
        />

        <AssetDetailAbout ledgerId={ledgerId} onContentChange={onAboutContentChange} />

        {isAssetNewsEnabled && showMarketDataSection && <MarketDataSourceFooter />}
      </div>
    </div>
  );
}
