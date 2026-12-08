import React from "react";
import { useTranslation } from "~/context/Locale";
import { Box, Button, Text } from "@ledgerhq/lumen-ui-rnative";
import { SettingsRow } from "@features/flow-settings";
import { formatCurrentHistoryDisplay } from "./deviceSimulationLabels";
import { useDeviceSimulationDevToolViewModel } from "./useDeviceSimulationDevToolViewModel";

const DeviceSimulationDevToolContent = () => {
  const { t } = useTranslation();
  const {
    deviceModels,
    currentHistoryLabels,
    isResetEnabled,
    isDeviceSeen,
    toggleDevice,
    resetDevices,
  } = useDeviceSimulationDevToolViewModel();

  const currentHistoryDisplay = formatCurrentHistoryDisplay(t, currentHistoryLabels);

  return (
    <>
      <Box lx={{ paddingHorizontal: "s24", paddingBottom: "s16", paddingTop: "s8", gap: "s16" }}>
        <Text typography="body2" lx={{ color: "muted" }}>
          {t("settings.debug.deviceSimulationDevTool.description")}
        </Text>
        <Text typography="body2" lx={{ color: "muted" }} testID="device-simulation-current-history">
          {t("settings.debug.deviceSimulationDevTool.currentHistory", {
            devices: currentHistoryDisplay,
          })}
        </Text>
        <Text typography="body2" lx={{ color: "muted" }}>
          {t("settings.debug.deviceSimulationDevTool.resetWarning")}
        </Text>
      </Box>
      {deviceModels.map(model => (
        <SettingsRow
          key={model.id}
          title={t(`settings.debug.deviceSimulationDevTool.devices.${model.labelKey}`)}
          description={t("settings.debug.deviceSimulationDevTool.deviceDesc")}
          trailing={{
            type: "toggle",
            value: isDeviceSeen(model.id),
            onToggle: enabled => toggleDevice(model.id, enabled),
          }}
        />
      ))}
      <Box lx={{ paddingHorizontal: "s24", paddingVertical: "s16" }}>
        <Button
          appearance="accent"
          size="md"
          onPress={resetDevices}
          disabled={!isResetEnabled}
          testID="device-simulation-reset"
        >
          {t("settings.debug.deviceSimulationDevTool.reset")}
        </Button>
      </Box>
    </>
  );
};

export default DeviceSimulationDevToolContent;
