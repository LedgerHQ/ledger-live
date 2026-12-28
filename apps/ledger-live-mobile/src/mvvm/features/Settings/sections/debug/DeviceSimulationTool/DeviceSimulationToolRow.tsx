import React from "react";
import { useNavigation } from "@react-navigation/native";
import { Devices } from "@ledgerhq/lumen-ui-rnative/symbols";
import { SettingsRow } from "@features/flow-settings";
import { ScreenName } from "~/const";
import { useTranslation } from "~/context/Locale";
import { StackNavigatorNavigation } from "~/components/RootNavigator/types/helpers";
import { SettingsNavigatorStackParamList } from "~/components/RootNavigator/types/SettingsNavigator";
import { useDeviceSimulationToolViewModel } from "./useDeviceSimulationToolViewModel";

export function DeviceSimulationToolRow() {
  const { t } = useTranslation();
  const navigation = useNavigation<StackNavigatorNavigation<SettingsNavigatorStackParamList>>();
  const { currentHistory } = useDeviceSimulationToolViewModel();

  return (
    <SettingsRow
      title={t("settings.debug.deviceSimulationDevTool.title")}
      description={currentHistory}
      icon={<Devices size={24} color="base" />}
      trailing={{
        type: "chevron",
        onSelect: () => navigation.navigate(ScreenName.DebugDeviceSimulation),
      }}
      testID="device-simulation-row"
    />
  );
}
