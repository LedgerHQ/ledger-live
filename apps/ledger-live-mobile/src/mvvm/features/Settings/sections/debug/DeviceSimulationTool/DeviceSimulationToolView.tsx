import React from "react";
import { Box, Button, Text } from "@ledgerhq/lumen-ui-rnative";
import { SettingsRow } from "@features/flow-settings";
import type { DeviceSimulationToolViewProps } from "./useDeviceSimulationToolViewModel";

export function DeviceSimulationToolView({
  description,
  currentHistory,
  resetWarning,
  deviceDescription,
  resetLabel,
  devices,
  isResetEnabled,
  toggleDevice,
  resetDevices,
}: Readonly<DeviceSimulationToolViewProps>) {
  return (
    <>
      <Box lx={{ paddingHorizontal: "s24", paddingBottom: "s16", paddingTop: "s8", gap: "s16" }}>
        <Text typography="body2" lx={{ color: "muted" }}>
          {description}
        </Text>
        <Text typography="body2" lx={{ color: "muted" }} testID="device-simulation-current-history">
          {currentHistory}
        </Text>
        <Text typography="body2" lx={{ color: "muted" }}>
          {resetWarning}
        </Text>
      </Box>
      {devices.map(device => (
        <SettingsRow
          key={device.id}
          title={device.title}
          description={deviceDescription}
          trailing={{
            type: "toggle",
            value: device.isSeen,
            onToggle: enabled => toggleDevice(device.id, enabled),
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
          {resetLabel}
        </Button>
      </Box>
    </>
  );
}
