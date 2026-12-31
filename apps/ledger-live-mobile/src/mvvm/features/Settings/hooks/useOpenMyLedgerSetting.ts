import { useCallback } from "react";
import { useNavigation } from "@react-navigation/native";
import { useIsNewSettingsEnabled } from "@features/flow-settings";
import { unlockDeveloperTools } from "~/actions/settings";
import { useDispatch } from "~/context/hooks";
import { NavigatorName, ScreenName } from "~/const";
import type { BaseNavigation } from "~/components/RootNavigator/types/helpers";

const NEW_SETTINGS_PARAMS = {
  provider: { section: "debug", debugSection: "configuration" },
  developerMode: { section: "developer" },
} as const;

/** Opens the page of a My Ledger setting. The new Settings hide these pages, so it unlocks them. */
export function useOpenMyLedgerSetting(setting: "provider" | "developerMode"): () => void {
  const navigation = useNavigation<BaseNavigation>();
  const dispatch = useDispatch();
  const isNewSettingsEnabled = useIsNewSettingsEnabled();

  return useCallback(() => {
    if (!isNewSettingsEnabled) {
      navigation.navigate(NavigatorName.Base, {
        screen: NavigatorName.Settings,
        params: { screen: ScreenName.ExperimentalSettings },
      });
      return;
    }
    dispatch(unlockDeveloperTools());
    navigation.navigate(NavigatorName.Base, {
      screen: NavigatorName.Settings,
      params: { screen: ScreenName.SettingsSection, params: NEW_SETTINGS_PARAMS[setting] },
    });
  }, [navigation, dispatch, isNewSettingsEnabled, setting]);
}
