import React, { useCallback } from "react";
import { Linking } from "react-native";
import { AccountGeoRestrictionBanner } from "@features/flow-account-detail-notices";
import { urls } from "~/utils/urls";
import { ASSET_DETAIL_TEST_IDS } from "../../../../testIds";

type Props = Readonly<{
  show: boolean;
}>;

export function GeoRestrictionBanner({ show }: Props) {
  const onOpenLink = useCallback((link: string) => {
    void Linking.openURL(link);
  }, []);

  if (!show) return null;

  return (
    <AccountGeoRestrictionBanner
      link={urls.adiGeoRestriction}
      onOpenLink={onOpenLink}
      testID={ASSET_DETAIL_TEST_IDS.geoRestrictionBanner}
    />
  );
}
