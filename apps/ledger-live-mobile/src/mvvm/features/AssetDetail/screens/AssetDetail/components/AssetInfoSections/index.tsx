import React from "react";
import type { AssetDetailAboutContent } from "@features/flow-asset-detail-about";
import type { AssetDetailNewsContent } from "@features/flow-asset-detail-news";
import { AssetInfoSectionsView } from "./AssetInfoSectionsView";
import { useAssetInfoSectionsViewModel } from "./useAssetInfoSectionsViewModel";

type Props = Readonly<{
  marketApiId?: string;
  knownLedgerIds?: readonly string[];
  knownMarketId?: string;
  onNewsContentChange?: (content: AssetDetailNewsContent) => void;
  onAboutContentChange?: (content: AssetDetailAboutContent) => void;
}>;

export function AssetInfoSections({
  marketApiId,
  knownLedgerIds,
  knownMarketId,
  onNewsContentChange,
  onAboutContentChange,
}: Props) {
  const viewModel = useAssetInfoSectionsViewModel({ marketApiId, knownLedgerIds, knownMarketId });
  return (
    <AssetInfoSectionsView
      {...viewModel}
      onNewsContentChange={onNewsContentChange}
      onAboutContentChange={onAboutContentChange}
    />
  );
}
