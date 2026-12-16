import React from "react";
import { AssetInfoSectionsView } from "./AssetInfoSectionsView";
import { useAssetInfoSectionsViewModel } from "./useAssetInfoSectionsViewModel";

type Props = Readonly<{
  marketApiId?: string;
  knownLedgerIds?: readonly string[];
  knownMarketId?: string;
}>;

export function AssetInfoSections({ marketApiId, knownLedgerIds, knownMarketId }: Props) {
  const viewModel = useAssetInfoSectionsViewModel({ marketApiId, knownLedgerIds, knownMarketId });
  return <AssetInfoSectionsView {...viewModel} />;
}
