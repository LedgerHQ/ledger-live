import React from "react";
import { useTranslation } from "react-i18next";
import { TrackScreen } from "@shared/analytics-react";
import { ASSET_DETAIL_TRACKING_PAGE_NAME } from "LLD/features/AssetDetail/constants";
import { AssetDetailView } from "./AssetDetailView";
import { ScrubbedPriceProvider } from "./context/ScrubbedPriceContext";
import { useAssetDetailViewModel } from "./hooks/useAssetDetailViewModel";
import { useAssetWithFundsSnapshot } from "./hooks/useAssetWithFundsSnapshot";

const AssetDetail = () => {
  const { t } = useTranslation();
  const viewModel = useAssetDetailViewModel();

  const isReady = viewModel.mode === "ready";
  const currencyId = isReady
    ? (viewModel.distributionItem?.currency.id ?? viewModel.ledgerId)
    : undefined;
  const assetWithFunds = useAssetWithFundsSnapshot({
    assetKey: currencyId,
    isReady: isReady && !viewModel.isDistributionLoading,
    assetWithFunds: isReady && (viewModel.distributionItem?.amount ?? 0) > 0,
  });

  if (viewModel.mode === "not-found") {
    return <section className="border border-dashed p-16">{t("assetDetails.notFound")}</section>;
  }

  return (
    <>
      {assetWithFunds !== undefined && (
        <TrackScreen
          category={ASSET_DETAIL_TRACKING_PAGE_NAME}
          currency={currencyId}
          assetWithFunds={assetWithFunds}
        />
      )}
      <ScrubbedPriceProvider>
        <AssetDetailView viewModel={viewModel} />
      </ScrubbedPriceProvider>
    </>
  );
};

export default AssetDetail;
