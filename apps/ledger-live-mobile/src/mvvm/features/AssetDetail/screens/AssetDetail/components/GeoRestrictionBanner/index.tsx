import React from "react";
import { AccountGeoRestrictionBanner } from "@features/flow-account-detail-notices";
import { urls } from "~/utils/urls";
import { ASSET_DETAIL_TEST_IDS } from "../../../../testIds";

type Props = Readonly<{
  show: boolean;
  onOpenLink: (link: string) => void;
}>;

export function GeoRestrictionBanner({ show, onOpenLink }: Props) {
  if (!show) return null;

  return (
    <AccountGeoRestrictionBanner
      link={urls.adiGeoRestriction}
      onOpenLink={onOpenLink}
      testID={ASSET_DETAIL_TEST_IDS.geoRestrictionBanner}
    />
  );
}
