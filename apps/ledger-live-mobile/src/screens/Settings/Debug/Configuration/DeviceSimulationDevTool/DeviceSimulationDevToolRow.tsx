import React from "react";
import { useNavigation } from "@react-navigation/native";
import { Devices } from "@ledgerhq/lumen-ui-rnative/symbols";
import { SettingsRow } from "@features/flow-settings/native";
import { ScreenName } from "~/const";
import { useTranslation } from "~/context/Locale";
import { StackNavigatorNavigation } from "~/components/RootNavigator/types/helpers";
import { SettingsNavigatorStackParamList } from "~/components/RootNavigator/types/SettingsNavigator";
import { formatCurrentHistoryDisplay } from "./deviceSimulationLabels";
import { useDeviceSimulationDevToolViewModel } from "./useDeviceSimulationDevToolViewModel";

const DeviceSimulationDevToolRow = () => {
  const { t } = useTranslation();
  const navigation = useNavigation<StackNavigatorNavigation<SettingsNavigatorStackParamList>>();
  const { currentHistoryLabels } = useDeviceSimulationDevToolViewModel();

  const currentHistoryDisplay = formatCurrentHistoryDisplay(t, currentHistoryLabels);

  return (
    <SettingsRow
      title={t("settings.debug.deviceSimulationDevTool.title")}
      description={t("settings.debug.deviceSimulationDevTool.currentHistory", {
        devices: currentHistoryDisplay,
      })}
      icon={<Devices size={24} color="base" />}
      trailing={{
        type: "chevron",
        onSelect: () => navigation.navigate(ScreenName.DebugDeviceSimulation),
      }}
      testID="device-simulation-row"
    />
  );
};

export default DeviceSimulationDevToolRow;
