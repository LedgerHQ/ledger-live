import React, { useCallback } from "react";
import { useNavigate } from "react-router";
import { PerpsAssetCta } from "@features/flow-perps-asset-entry-points";

type AssetDetailPerpsCtaProps = Readonly<{
  currencyId: string | undefined;
  trackingPage: string;
}>;

export function AssetDetailPerpsCta({ currencyId, trackingPage }: AssetDetailPerpsCtaProps) {
  const navigate = useNavigate();
  const onOpenPerps = useCallback(
    function onOpenPerps() {
      navigate("/perps");
    },
    [navigate],
  );

  return <PerpsAssetCta currencyId={currencyId} page={trackingPage} onOpenPerps={onOpenPerps} />;
}
