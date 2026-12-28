import React from "react";
import { AssetDetailAbout, type AssetDetailAboutContent } from "@features/flow-asset-detail-about";
import { AssetDetailNews, type AssetDetailNewsContent } from "@features/flow-asset-detail-news";

type Props = Readonly<{
  marketId?: string;
  ledgerId?: string;
  onNewsContentChange?: (content: AssetDetailNewsContent) => void;
  onAboutContentChange?: (content: AssetDetailAboutContent) => void;
}>;

export function AssetInfoSectionsView({
  marketId,
  ledgerId,
  onNewsContentChange,
  onAboutContentChange,
}: Props) {
  return (
    <>
      <AssetDetailNews
        marketId={marketId}
        currencyId={ledgerId}
        onContentChange={onNewsContentChange}
      />
      <AssetDetailAbout ledgerId={ledgerId} onContentChange={onAboutContentChange} />
    </>
  );
}
