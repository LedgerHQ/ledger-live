import React, { Suspense } from "react";
import { useTranslation } from "react-i18next";
import type { AccountDetailTarget } from "../../../types";
import { AssetsSectionHeaderView } from "./AssetsSectionHeaderView";
import { useAddAssetViewModel } from "./useAddAssetViewModel";

type Props = Readonly<{ target: AccountDetailTarget }>;

type WithFamilyProps = Props & Readonly<{ title: string; addAssetLabel: string }>;

// Reads the family, which loads on demand: split out so the title shows while it loads.
const HeaderWithAddAsset = ({ target, title, addAssetLabel }: WithFamilyProps) => {
  const { isVisible, onAddAsset } = useAddAssetViewModel(target);

  return (
    <AssetsSectionHeaderView
      title={title}
      addAssetLabel={isVisible ? addAssetLabel : undefined}
      onAddAsset={onAddAsset}
    />
  );
};

export const AssetsSectionHeader = ({ target }: Props) => {
  const { t } = useTranslation();
  const title = t("accountDetail.assets.title");

  return (
    <Suspense fallback={<AssetsSectionHeaderView title={title} />}>
      <HeaderWithAddAsset
        target={target}
        title={title}
        addAssetLabel={t("accountDetail.assets.add")}
      />
    </Suspense>
  );
};
