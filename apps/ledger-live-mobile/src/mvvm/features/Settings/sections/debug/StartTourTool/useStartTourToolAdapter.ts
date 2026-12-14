import { useMemo } from "react";
import { useNavigation } from "@react-navigation/native";
import type { StartTourToolProps } from "@features/flow-settings-debug/native";
import { ScreenName } from "~/const";
import type { StackNavigatorNavigation } from "~/components/RootNavigator/types/helpers";
import type { SettingsNavigatorStackParamList } from "~/components/RootNavigator/types/SettingsNavigator";

export function useStartTourToolAdapter(): StartTourToolProps {
  const navigation = useNavigation<StackNavigatorNavigation<SettingsNavigatorStackParamList>>();
  return useMemo(
    () => ({
      onOpenProductTour: () => navigation.navigate(ScreenName.DebugProductTour),
      onOpenQ2Tour: () => navigation.navigate(ScreenName.DebugQ2WalletV4Tour),
      onOpenQ3Tour: () => navigation.navigate(ScreenName.DebugQ3WalletV4Tour),
    }),
    [navigation],
  );
}
