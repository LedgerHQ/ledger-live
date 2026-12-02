import { useCallback, useMemo } from "react";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import {
  getBorrowAssetEntry,
  resolveBorrowAssetTarget,
  type BorrowAssetTarget,
} from "@features/platform-borrow";
import { useFeature } from "@features/platform-feature-flags";
import { track } from "@shared/analytics";
import type { DistributionItem } from "@ledgerhq/types-live";
import { NavigatorName, ScreenName } from "~/const";
import type { BaseNavigatorStackParamList } from "~/components/RootNavigator/types/BaseNavigator";
import { useBorrowLiveConfig } from "LLM/features/Borrow/hooks/useBorrowLiveConfig";
import { getFundedCurrencyIds } from "LLM/features/Borrow/utils/getFundedCurrencyIds";
import { BORROW_ASSET_CTA_TRACKING_ID } from "./constants";

export type BorrowAssetCtaProps = Readonly<{
  distributionItem: DistributionItem | undefined;
  trackingPage: string;
}>;

export type BorrowAssetCtaViewModel = Readonly<{
  target: BorrowAssetTarget | undefined;
  ticker: string;
  trackingPage: string;
  onPress: () => void;
}>;

export function useBorrowAssetCtaViewModel({
  distributionItem,
  trackingPage,
}: BorrowAssetCtaProps): BorrowAssetCtaViewModel {
  const borrowLiveApp = useBorrowLiveConfig();
  const borrowMarkets = useFeature("borrowMarkets");
  const navigation = useNavigation<NativeStackNavigationProp<BaseNavigatorStackParamList>>();

  const isBorrowEnabled = !!borrowLiveApp?.enabled && !!borrowMarkets?.enabled;
  const markets = borrowMarkets?.params?.markets;
  const accounts = distributionItem?.accounts;

  const target = useMemo(() => {
    if (!isBorrowEnabled || !accounts) return undefined;
    return resolveBorrowAssetTarget({ markets, fundedCurrencyIds: getFundedCurrencyIds(accounts) });
  }, [isBorrowEnabled, markets, accounts]);

  const onPress = useCallback(() => {
    if (!target) return;
    track("button_clicked", {
      button: BORROW_ASSET_CTA_TRACKING_ID,
      flow: "borrow",
      page: trackingPage,
      currency: target.currencyId,
      role: target.role,
    });
    navigation.navigate(NavigatorName.Borrow, {
      screen: ScreenName.Borrow,
      params: { ...getBorrowAssetEntry(target), openId: String(Date.now()) },
    });
  }, [navigation, target, trackingPage]);

  return {
    target,
    ticker: distributionItem?.currency.ticker ?? "",
    trackingPage,
    onPress,
  };
}
