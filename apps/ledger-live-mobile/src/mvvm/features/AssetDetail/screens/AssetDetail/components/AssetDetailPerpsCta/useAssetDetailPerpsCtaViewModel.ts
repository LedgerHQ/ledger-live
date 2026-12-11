import { useCallback } from "react";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { NavigatorName, ScreenName } from "~/const";
import type { BaseNavigatorStackParamList } from "~/components/RootNavigator/types/BaseNavigator";

export function useAssetDetailPerpsCtaViewModel() {
  const navigation = useNavigation<NativeStackNavigationProp<BaseNavigatorStackParamList>>();

  const onOpenPerps = useCallback(
    function onOpenPerps() {
      navigation.navigate(NavigatorName.Perps, { screen: ScreenName.PerpsTab });
    },
    [navigation],
  );

  return { onOpenPerps };
}
