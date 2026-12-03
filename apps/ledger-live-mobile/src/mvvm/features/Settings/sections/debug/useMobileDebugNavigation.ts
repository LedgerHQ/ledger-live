import { useMemo } from "react";
import { CommonActions, useNavigation } from "@react-navigation/native";
import type { DebugNavigationPort } from "@features/flow-settings-debug";
import { ScreenName } from "~/const";
import type { StackNavigatorNavigation } from "~/components/RootNavigator/types/helpers";
import type { SettingsNavigatorStackParamList } from "~/components/RootNavigator/types/SettingsNavigator";
import { getMobileDebugRoute } from "./debugScreenRoutes";

type DebugNavigation = StackNavigatorNavigation<
  SettingsNavigatorStackParamList,
  ScreenName.SettingsSection
>;

export function useMobileDebugNavigation(): DebugNavigationPort {
  const navigation = useNavigation<DebugNavigation>();

  return useMemo(
    () => ({
      open: destination => {
        switch (destination.kind) {
          case "hub":
            navigation.navigate(ScreenName.SettingsSection, { section: "debug" });
            return;
          case "menu":
            navigation.push(ScreenName.SettingsSection, {
              section: "debug",
              debugSection: destination.section,
            });
            return;
          case "screen": {
            const route = getMobileDebugRoute(destination.screen);
            if (route) {
              navigation.dispatch(
                CommonActions.navigate(typeof route === "string" ? { name: route } : route),
              );
            }
          }
        }
      },
    }),
    [navigation],
  );
}
