import React from "react";
import { PerpsAssetCta } from "@features/flow-perps-asset-entry-points";
import { useAssetDetailPerpsCtaViewModel } from "./useAssetDetailPerpsCtaViewModel";

type AssetDetailPerpsCtaProps = Readonly<{
  currencyId: string | undefined;
  trackingPage: string;
}>;

export function AssetDetailPerpsCta({ currencyId, trackingPage }: AssetDetailPerpsCtaProps) {
  const { onOpenPerps } = useAssetDetailPerpsCtaViewModel();

  return <PerpsAssetCta currencyId={currencyId} page={trackingPage} onOpenPerps={onOpenPerps} />;
}
