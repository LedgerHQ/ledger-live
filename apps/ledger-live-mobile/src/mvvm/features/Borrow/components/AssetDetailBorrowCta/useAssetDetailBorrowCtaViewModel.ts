import { useCallback, useMemo } from "react";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { createBorrowOpenId, type BorrowEntry } from "@features/platform-borrow";
import type { DistributionItem } from "@ledgerhq/types-live";
import { NavigatorName, ScreenName } from "~/const";
import type { BaseNavigatorStackParamList } from "~/components/RootNavigator/types/BaseNavigator";
import { getFundedCurrencyTickers } from "LLM/features/Borrow/utils/getFundedCurrencyTickers";

export function useAssetDetailBorrowCtaViewModel(distributionItem: DistributionItem | undefined) {
  const navigation = useNavigation<NativeStackNavigationProp<BaseNavigatorStackParamList>>();
  const accounts = distributionItem?.accounts;

  const fundedCurrencyTickers = useMemo(() => getFundedCurrencyTickers(accounts ?? []), [accounts]);

  const onOpenBorrow = useCallback(
    function onOpenBorrow(entry: BorrowEntry) {
      navigation.navigate(NavigatorName.Borrow, {
        screen: ScreenName.Borrow,
        params: { ...entry, openId: createBorrowOpenId() },
      });
    },
    [navigation],
  );

  return { fundedCurrencyTickers, onOpenBorrow };
}
