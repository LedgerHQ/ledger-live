import React from "react";
import { useTranslation } from "react-i18next";
import { TrackScreen } from "@shared/analytics-react";
import { useFeature } from "@features/platform-feature-flags";
import { ASSET_DETAIL_TRACKING_PAGE_NAME } from "LLD/features/AssetDetail/constants";
import { AssetDetailView } from "./AssetDetailView";
import { ScrubbedPriceProvider } from "./context/ScrubbedPriceContext";
import { useAssetDetailViewModel } from "./hooks/useAssetDetailViewModel";
import { useAssetNewsPageProperties } from "./hooks/useAssetNewsPageProperties";
import { useAssetWithFundsSnapshot } from "./hooks/useAssetWithFundsSnapshot";

const AssetDetail = () => {
  const { t } = useTranslation();
  const viewModel = useAssetDetailViewModel();
  const isAssetNewsEnabled = useFeature("assetNews")?.enabled === true;

  const isReady = viewModel.mode === "ready";
  const currencyId = isReady
    ? (viewModel.distributionItem?.currency.id ?? viewModel.ledgerId)
    : undefined;
  const assetWithFunds = useAssetWithFundsSnapshot({
    assetKey: currencyId ?? (isReady ? viewModel.marketData.marketId : undefined),
    isReady: isReady && !viewModel.isDistributionLoading,
    assetWithFunds: isReady && (viewModel.distributionItem?.amount ?? 0) > 0,
  });

  const { pageProperties, onNewsContentChange, onAboutContentChange } = useAssetNewsPageProperties({
    assetKey: currencyId,
    marketId: isReady ? viewModel.marketData.marketId : undefined,
    ledgerId: isReady ? viewModel.ledgerId : undefined,
    isMarketLoading: !isReady || viewModel.marketData.isLoading,
  });

  if (viewModel.mode === "not-found") {
    return <section className="border border-dashed p-16">{t("assetDetails.notFound")}</section>;
  }

  return (
    <>
      {assetWithFunds !== undefined && pageProperties !== undefined && (
        <TrackScreen
          category={ASSET_DETAIL_TRACKING_PAGE_NAME}
          currency={currencyId}
          assetWithFunds={assetWithFunds}
          {...pageProperties}
        />
      )}
      <ScrubbedPriceProvider>
        <AssetDetailView
          viewModel={viewModel}
          isAssetNewsEnabled={isAssetNewsEnabled}
          onNewsContentChange={onNewsContentChange}
          onAboutContentChange={onAboutContentChange}
        />
      </ScrubbedPriceProvider>
    </>
  );
};

export default AssetDetail;
