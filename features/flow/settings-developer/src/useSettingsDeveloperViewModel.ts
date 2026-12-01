import { useCallback, useMemo } from "react";
import { useSettingsDeveloperLabels } from "./copy/useSettingsDeveloperLabels";
import type {
  SettingsDeveloperProps,
  SettingsDeveloperRowViewProps,
  SettingsDeveloperViewProps,
} from "./SettingsDeveloper.types";

type ToggleKey = "developerMode" | "allowDebugApps" | "allowExperimentalApps" | "mockAppUpdate";

export function useSettingsDeveloperViewModel({
  port,
  testID,
}: SettingsDeveloperProps): SettingsDeveloperViewProps {
  const { values, setValue } = port;
  const labels = useSettingsDeveloperLabels();

  const toggle = useCallback(
    (key: ToggleKey) => (value: boolean) => setValue({ key, value }),
    [setValue],
  );

  const rows = useMemo<readonly SettingsDeveloperRowViewProps[]>(
    () => [
      {
        id: "developerMode",
        title: labels.developerMode.title,
        description: labels.developerMode.description,
        trailing: {
          type: "toggle",
          value: values.developerMode,
          onToggle: toggle("developerMode"),
        },
        disabled: values.developerModeReadOnly,
        testID: "settings-developer-developer-mode",
      },
      {
        id: "allowDebugApps",
        title: labels.allowDebugApps.title,
        description: labels.allowDebugApps.description,
        trailing: {
          type: "toggle",
          value: values.allowDebugApps,
          onToggle: toggle("allowDebugApps"),
        },
        testID: "settings-developer-allow-debug-apps",
      },
      {
        id: "allowExperimentalApps",
        title: labels.allowExperimentalApps.title,
        description: labels.allowExperimentalApps.description,
        trailing: {
          type: "toggle",
          value: values.allowExperimentalApps,
          onToggle: toggle("allowExperimentalApps"),
        },
        testID: "settings-developer-allow-experimental-apps",
      },
      {
        id: "mockAppUpdate",
        title: labels.mockAppUpdate.title,
        description: labels.mockAppUpdate.description,
        trailing: {
          type: "toggle",
          value: values.mockAppUpdate,
          onToggle: toggle("mockAppUpdate"),
        },
        settingId: "mockAppUpdate",
        testID: "settings-developer-mock-app-update",
      },
    ],
    [labels, values, toggle],
  );

  return { rows, testID };
}
