import { useCallback } from "react";
import { useNavigation, type NavigationProp, type ParamListBase } from "@react-navigation/native";
import { NavigatorName, ScreenName } from "~/const";

export function useOpenExperimentalSettings(): () => void {
  const navigation = useNavigation<NavigationProp<ParamListBase>>();
  return useCallback(() => {
    navigation.navigate(NavigatorName.Base, {
      screen: NavigatorName.Settings,
      params: { screen: ScreenName.ExperimentalSettings },
    });
  }, [navigation]);
}
