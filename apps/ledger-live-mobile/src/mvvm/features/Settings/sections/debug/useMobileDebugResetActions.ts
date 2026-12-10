import { useMemo } from "react";
import { Alert } from "react-native";
import { useDispatch } from "~/context/hooks";
import {
  restoreSettingsAssetManagement,
  settingsAssetManagementInitialState,
} from "@domain/entity-settings-asset-management";
import {
  setNotifications,
  settingsNotificationsInitialState,
} from "@domain/entity-settings-notifications";
import {
  restoreSettingsPrivacy,
  settingsPrivacyInitialState,
} from "@features/platform-settings-privacy";
import {
  restoreSettingsCurrency,
  settingsCurrencyInitialState,
} from "@features/platform-settings-currency";
import { restoreSettingsLanguage } from "@features/platform-settings-language";
import { restoreSettingsTheme, settingsThemeInitialState } from "@features/platform-settings-theme";
import {
  restoreSettingsSecurity,
  settingsSecurityInitialState,
} from "@domain/entity-settings-security";
import { dangerouslyOverrideState } from "~/actions/settings";
import { INITIAL_STATE as settings, initialSettingsLanguageState } from "~/reducers/settings";
import { forgetAllKnownDevices } from "~/reducers/knownDevices";

export function confirmDestructiveOperation(callback: () => void) {
  Alert.alert(
    "Destructive operation",
    "There is no coming back from this.",
    [
      { text: "Destroy", style: "destructive", onPress: callback },
      { text: "Cancel", style: "cancel" },
    ],
    { cancelable: true },
  );
}

export function useMobileDebugResetActions() {
  const dispatch = useDispatch();
  return useMemo(
    () => ({
      restoreSettings: () =>
        confirmDestructiveOperation(() => {
          dispatch(dangerouslyOverrideState({ settings }));
          dispatch(restoreSettingsSecurity(settingsSecurityInitialState));
          dispatch(setNotifications(settingsNotificationsInitialState));
          dispatch(restoreSettingsAssetManagement(settingsAssetManagementInitialState));
          dispatch(restoreSettingsPrivacy(settingsPrivacyInitialState));
          dispatch(restoreSettingsTheme(settingsThemeInitialState));
          dispatch(restoreSettingsLanguage(initialSettingsLanguageState()));
          dispatch(restoreSettingsCurrency(settingsCurrencyInitialState));
        }),
      forgetDevices: () => confirmDestructiveOperation(() => dispatch(forgetAllKnownDevices())),
    }),
    [dispatch],
  );
}
