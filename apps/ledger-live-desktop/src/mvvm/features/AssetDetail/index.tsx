import React from "react";
import { useTranslation } from "react-i18next";
import { TrackScreen } from "@shared/analytics-react";
import { ASSET_DETAIL_TRACKING_PAGE_NAME } from "LLD/features/AssetDetail/constants";
import { AssetDetailView } from "./AssetDetailView";
import { ScrubbedPriceProvider } from "./context/ScrubbedPriceContext";
import { useAssetDetailViewModel } from "./hooks/useAssetDetailViewModel";

const AssetDetail = () => {
  const { t } = useTranslation();
  const viewModel = useAssetDetailViewModel();

  if (viewModel.mode === "not-found") {
    return <section className="border border-dashed p-16">{t("assetDetails.notFound")}</section>;
  }

  const currencyId = viewModel.distributionItem?.currency.id ?? viewModel.ledgerId;

  return (
    <>
      <TrackScreen category={ASSET_DETAIL_TRACKING_PAGE_NAME} currency={currencyId} />
      <ScrubbedPriceProvider>
        <AssetDetailView viewModel={viewModel} />
      </ScrubbedPriceProvider>
    </>
  );
};

export default AssetDetail;
