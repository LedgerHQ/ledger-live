import { useMemo } from "react";
import type { SettingsHomeDevTools } from "@features/flow-settings/native";
import { openDebugMenu } from "~/actions/appstate";
import { ScreenName } from "~/const";
import { useDispatch } from "~/context/hooks";
import type { StackNavigatorNavigation } from "~/components/RootNavigator/types/helpers";
import type { SettingsNavigatorStackParamList } from "~/components/RootNavigator/types/SettingsNavigator";
import { useIsDebugVisible } from "./useIsDebugVisible";

type SettingsNavigation = StackNavigatorNavigation<
  SettingsNavigatorStackParamList,
  ScreenName.SettingsScreen
>;

/** Developer and Debug rows of the Settings home: both in dev builds or once unlocked from About. */
export function useSettingsDevTools(navigation: SettingsNavigation): SettingsHomeDevTools {
  const dispatch = useDispatch();
  const isDevToolsVisible = useIsDebugVisible();

  return useMemo(
    () => ({
      onOpenDeveloper: isDevToolsVisible
        ? () => {
            dispatch(openDebugMenu());
            navigation.navigate(ScreenName.SettingsSection, { section: "developer" });
          }
        : undefined,
      onOpenDebug: isDevToolsVisible
        ? () => {
            dispatch(openDebugMenu());
            navigation.navigate(ScreenName.SettingsSection, { section: "debug" });
          }
        : undefined,
    }),
    [dispatch, navigation, isDevToolsVisible],
  );
}
