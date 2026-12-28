import React from "react";
import type { DistributionItem } from "@ledgerhq/types-live";
import { AccountGeoRestrictionBanner } from "@features/flow-account-detail-notices";
import { urls } from "~/config/urls";
import { openURL } from "~/renderer/linking";
import { useGeoRestrictionBannerViewModel } from "./useGeoRestrictionBannerViewModel";

type GeoRestrictionBannerProps = Readonly<{
  distributionItem?: DistributionItem;
}>;

export function GeoRestrictionBanner({ distributionItem }: GeoRestrictionBannerProps) {
  const { show } = useGeoRestrictionBannerViewModel({ distributionItem });

  if (!show) return null;

  return (
    <AccountGeoRestrictionBanner
      link={urls.adiGeoRestriction}
      onOpenLink={openURL}
      testID="asset-detail-geo-restriction"
    />
  );
}
