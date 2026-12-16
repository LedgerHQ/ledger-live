import React from "react";
import { AssetDetailAbout } from "@features/flow-asset-detail-about";
import { AssetDetailNews } from "@features/flow-asset-detail-news";

type Props = Readonly<{
  marketId?: string;
  ledgerId?: string;
}>;

export function AssetInfoSectionsView({ marketId, ledgerId }: Props) {
  return (
    <>
      <AssetDetailNews marketId={marketId} />
      <AssetDetailAbout ledgerId={ledgerId} />
    </>
  );
}
