import React from "react";
import type { AccountDetailTarget } from "../../types";
import { AssetsSectionHeader } from "./AssetsSectionHeader";
import { AssetsSectionView } from "./AssetsSectionView";
import { useAssetsSectionViewModel } from "./useAssetsSectionViewModel";

type Props = Readonly<{ target: AccountDetailTarget }>;

export function AssetsSection({ target }: Props) {
  return (
    <AssetsSectionView
      viewModel={useAssetsSectionViewModel(target)}
      header={<AssetsSectionHeader target={target} />}
    />
  );
}
