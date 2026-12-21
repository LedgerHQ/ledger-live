import { useMemo } from "react";
import type { SettingsHomeDevTools } from "@features/flow-settings/native";
import { ScreenName } from "~/const";
import type { StackNavigatorNavigation } from "~/components/RootNavigator/types/helpers";
import type { SettingsNavigatorStackParamList } from "~/components/RootNavigator/types/SettingsNavigator";
import { useIsDebugVisible } from "./useIsDebugVisible";

type SettingsNavigation = StackNavigatorNavigation<
  SettingsNavigatorStackParamList,
  ScreenName.SettingsScreen
>;

/** Developer and Debug rows of the Settings home: both in dev builds or once unlocked from About. */
export function useSettingsDevTools(navigation: SettingsNavigation): SettingsHomeDevTools {
  const isDevToolsVisible = useIsDebugVisible();

  return useMemo(
    () => ({
      onOpenDeveloper: isDevToolsVisible
        ? () => {
            navigation.navigate(ScreenName.SettingsSection, { section: "developer" });
          }
        : undefined,
      onOpenDebug: isDevToolsVisible
        ? () => {
            navigation.navigate(ScreenName.SettingsSection, { section: "debug" });
          }
        : undefined,
    }),
    [navigation, isDevToolsVisible],
  );
}
