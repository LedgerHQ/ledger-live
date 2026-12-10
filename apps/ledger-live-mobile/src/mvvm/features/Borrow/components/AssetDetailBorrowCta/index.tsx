import React from "react";
import { BorrowAssetCta } from "@features/flow-borrow-asset-cta";
import type { DistributionItem } from "@ledgerhq/types-live";
import { useAssetDetailBorrowCtaViewModel } from "./useAssetDetailBorrowCtaViewModel";

type AssetDetailBorrowCtaProps = Readonly<{
  distributionItem: DistributionItem | undefined;
  trackingPage: string;
}>;

export function AssetDetailBorrowCta({
  distributionItem,
  trackingPage,
}: AssetDetailBorrowCtaProps) {
  const { fundedCurrencyTickers, onOpenBorrow } =
    useAssetDetailBorrowCtaViewModel(distributionItem);

  return (
    <BorrowAssetCta
      fundedCurrencyTickers={fundedCurrencyTickers}
      page={trackingPage}
      onOpenBorrow={onOpenBorrow}
    />
  );
}
