import React, { useCallback } from "react";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { PerpsAssetCta } from "@features/flow-perps-asset-entry-points";
import { NavigatorName, ScreenName } from "~/const";
import type { BaseNavigatorStackParamList } from "~/components/RootNavigator/types/BaseNavigator";

type AssetDetailPerpsCtaProps = Readonly<{
  currencyId: string | undefined;
  trackingPage: string;
}>;

export function AssetDetailPerpsCta({ currencyId, trackingPage }: AssetDetailPerpsCtaProps) {
  const navigation = useNavigation<NativeStackNavigationProp<BaseNavigatorStackParamList>>();
  const onOpenPerps = useCallback(
    function onOpenPerps() {
      navigation.navigate(NavigatorName.Perps, { screen: ScreenName.PerpsTab });
    },
    [navigation],
  );

  return <PerpsAssetCta currencyId={currencyId} page={trackingPage} onOpenPerps={onOpenPerps} />;
}
