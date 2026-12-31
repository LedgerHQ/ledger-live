import React from "react";
import { Box, Button, Tag } from "@ledgerhq/lumen-ui-rnative";
import { Bluetooth, Usb } from "@ledgerhq/lumen-ui-rnative/symbols";
import { DeviceVerdicts, type DeviceVerdict } from "@features/platform-device-kit";
import { useTranslation } from "@shared/i18n";
import type { DeviceStatusActiveDevice } from "./DeviceStatus.types";

/** Transport and battery; Reconnect instead when the active device dropped (PRD D20). */
export function DeviceStatusFacts({
  device,
  verdict,
  onReconnect,
}: Readonly<{
  device: DeviceStatusActiveDevice;
  verdict: DeviceVerdict;
  onReconnect: () => void;
}>) {
  const { t } = useTranslation();
  if (verdict === DeviceVerdicts.Dropped) {
    return (
      <Box lx={{ flexDirection: "row", marginTop: "s16" }}>
        <Button appearance="base" size="sm" onPress={onReconnect} testID="device-status-reconnect">
          {t("deviceStatus.reconnect")}
        </Button>
      </Box>
    );
  }
  if (!device.isConnected) return null;
  const transportIcon = { bluetooth: Bluetooth, usb: Usb }[device.transport];
  return (
    <Box lx={{ flexDirection: "row", gap: "s8", marginTop: "s16" }}>
      <Tag
        size="sm"
        appearance="gray"
        icon={transportIcon}
        label={t(`deviceStatus.transport.${device.transport}`)}
      />
      {device.batteryPercent === undefined ? null : (
        <Tag
          size="sm"
          appearance="gray"
          label={t("deviceStatus.battery", { percent: device.batteryPercent })}
        />
      )}
    </Box>
  );
}
