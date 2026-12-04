import { useCallback, useMemo, useState } from "react";
import { useSettingsDeveloperLabels } from "./copy/useSettingsDeveloperLabels";
import { useCatalogProviderRow } from "./useCatalogProviderRow";
import { useLocalAppRows } from "./useLocalAppRows";
import type {
  SettingsDeveloperProps,
  SettingsDeveloperRowViewProps,
  SettingsDeveloperViewProps,
} from "./SettingsDeveloper.types";

type ToggleKey =
  | "developerMode"
  | "allowDebugApps"
  | "allowExperimentalApps"
  | "mockAppUpdate"
  | "enablePlatformDevTools"
  | "exchangeTestPartnerMode";

export function useSettingsDeveloperViewModel({
  port,
  testID,
}: SettingsDeveloperProps): SettingsDeveloperViewProps {
  const { values, setValue, applyExchangeProviderInfo, openCalReference } = port;
  const labels = useSettingsDeveloperLabels();
  const catalogProviderRow = useCatalogProviderRow({ port, labels });
  const localAppRows = useLocalAppRows({ port, labels });
  const [providerInfo, setProviderInfo] = useState("");
  const [isProviderInfoApplied, setIsProviderInfoApplied] = useState(false);

  const toggle = useCallback(
    (key: ToggleKey) => (value: boolean) => setValue({ key, value }),
    [setValue],
  );

  const onToggleExchangeDevMode = useCallback(
    (value: boolean) => {
      setProviderInfo("");
      setIsProviderInfoApplied(false);
      setValue({ key: "exchangeDevMode", value });
    },
    [setValue],
  );

  const onChangeProviderInfo = useCallback((info: string) => {
    setProviderInfo(info);
    setIsProviderInfoApplied(false);
  }, []);

  const onSubmitProviderInfo = useCallback(() => {
    applyExchangeProviderInfo(providerInfo);
    setIsProviderInfoApplied(true);
  }, [applyExchangeProviderInfo, providerInfo]);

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
      catalogProviderRow,
      ...(values.enablePlatformDevTools === undefined
        ? []
        : [
            {
              id: "enablePlatformDevTools" as const,
              title: labels.enablePlatformDevTools.title,
              description: labels.enablePlatformDevTools.description,
              trailing: {
                type: "toggle" as const,
                value: values.enablePlatformDevTools,
                onToggle: toggle("enablePlatformDevTools"),
              },
              testID: "settings-developer-enable-platform-dev-tools",
            },
          ]),
      ...localAppRows,
      ...(openCalReference
        ? [
            {
              id: "calReference" as const,
              title: labels.calReference.title,
              description: labels.calReference.description,
              trailing: { type: "chevron" as const, onSelect: openCalReference },
              testID: "settings-developer-cal-reference",
            },
          ]
        : []),
      {
        id: "exchangeDevMode",
        title: labels.exchangeDevMode.title,
        description: labels.exchangeDevMode.description,
        trailing: {
          type: "toggle",
          value: values.exchangeDevMode,
          onToggle: onToggleExchangeDevMode,
        },
        testID: "settings-developer-exchange-dev-mode",
      },
      ...(values.exchangeDevMode
        ? [
            {
              id: "exchangeProviderInfo" as const,
              title: labels.exchangeProviderInfo.title,
              description: labels.exchangeProviderInfo.description,
              trailing: {
                type: "textInput" as const,
                value: providerInfo,
                placeholder: labels.exchangeProviderInfo.placeholder,
                onValueChange: onChangeProviderInfo,
                submit: {
                  label: labels.exchangeProviderInfo.apply,
                  onSelect: onSubmitProviderInfo,
                  disabled: providerInfo === "" || isProviderInfoApplied,
                },
              },
              testID: "settings-developer-exchange-provider-info",
            },
          ]
        : []),
      {
        id: "exchangeTestPartnerMode",
        title: labels.exchangeTestPartnerMode.title,
        description: labels.exchangeTestPartnerMode.description,
        trailing: {
          type: "toggle",
          value: values.exchangeTestPartnerMode,
          onToggle: toggle("exchangeTestPartnerMode"),
        },
        testID: "settings-developer-exchange-test-partner-mode",
      },
    ],
    [
      labels,
      values,
      catalogProviderRow,
      localAppRows,
      openCalReference,
      toggle,
      onToggleExchangeDevMode,
      providerInfo,
      isProviderInfoApplied,
      onChangeProviderInfo,
      onSubmitProviderInfo,
    ],
  );

  return { rows, testID };
}
