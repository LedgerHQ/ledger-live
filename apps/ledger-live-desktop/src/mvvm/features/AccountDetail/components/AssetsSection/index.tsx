import React, { Suspense } from "react";
import type { Account } from "@ledgerhq/types-live";
import { useLLDCoinFamily } from "~/renderer/families";
import { AssetsSectionHeader } from "./AssetsSectionHeader";
import { AssetsSectionView } from "./AssetsSectionView";
import { useAssetsSectionViewModel, type AssetsSectionFamily } from "./useAssetsSectionViewModel";

type Props = Readonly<{ account: Account }>;
type ContentProps = Props & Readonly<{ family?: AssetsSectionFamily }>;

function AssetsSectionContent({ account, family }: ContentProps) {
  const viewModel = useAssetsSectionViewModel(account, family);

  return (
    <AssetsSectionView viewModel={viewModel} header={<AssetsSectionHeader account={account} />} />
  );
}

function AssetsSectionWithFamily({ account }: Props) {
  const family = useLLDCoinFamily(account.currency.family);

  return <AssetsSectionContent account={account} family={family} />;
}

export function AssetsSection({ account }: Props) {
  return (
    <Suspense fallback={<AssetsSectionContent account={account} />}>
      <AssetsSectionWithFamily account={account} />
    </Suspense>
  );
}
