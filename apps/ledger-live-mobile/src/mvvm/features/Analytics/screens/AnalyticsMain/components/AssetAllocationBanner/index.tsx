import React, { memo } from "react";
import { AssetAllocationBannerView } from "./AssetAllocationBannerView";
import { useAssetAllocationBannerViewModel } from "./useAssetAllocationBannerViewModel";

export const AssetAllocationBanner = memo(function AssetAllocationBanner() {
  const viewModel = useAssetAllocationBannerViewModel();

  return <AssetAllocationBannerView {...viewModel} />;
});
