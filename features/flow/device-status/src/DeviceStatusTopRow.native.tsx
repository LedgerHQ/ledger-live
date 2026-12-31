import React from "react";
import { Box, Button, Spot, Tag, Text } from "@ledgerhq/lumen-ui-rnative";
import { DeviceVerdicts, type DeviceVerdict } from "@features/platform-device-kit";
import { useTranslation } from "@shared/i18n";
import type { DeviceStatusActiveDevice } from "./DeviceStatus.types";
import { DeviceStatusConnectedAgo } from "./DeviceStatusConnectedAgo";
import { GLYPHS, TAG_APPEARANCE, toneOf } from "./deviceStatusVisuals";

export function DeviceStatusTopRow({
  device,
  verdict,
  minutesSinceConnected,
  onReconnect,
}: Readonly<{
  device: DeviceStatusActiveDevice;
  verdict: DeviceVerdict;
  minutesSinceConnected?: number;
  onReconnect: () => void;
}>) {
  const { t } = useTranslation();
  const tone = toneOf(verdict);
  return (
    <Box lx={{ flexDirection: "row", alignItems: "center", gap: "s12" }}>
      <Spot size={48} icon={GLYPHS[device.glyph]} />
      <Box lx={{ flex: 1, gap: "s4" }}>
        <Text
          typography="heading4SemiBold"
          lx={{ color: "base" }}
          numberOfLines={1}
          testID="device-status-active-name"
        >
          {device.name}
        </Text>
        {minutesSinceConnected === undefined ? (
          <Text typography="body3" lx={{ color: tone }} numberOfLines={2}>
            {t(`deviceStatus.reason.${verdict}`)}
          </Text>
        ) : (
          <DeviceStatusConnectedAgo minutes={minutesSinceConnected} />
        )}
      </Box>
      {verdict === DeviceVerdicts.NotConnected ? (
        <Button appearance="base" size="sm" onPress={onReconnect} testID="device-status-reconnect">
          {t("deviceStatus.reconnect")}
        </Button>
      ) : (
        <Tag
          size="md"
          appearance={TAG_APPEARANCE[tone]}
          label={t(`deviceStatus.verdict.${verdict}`)}
          testID={`device-status-verdict-${verdict}`}
        />
      )}
    </Box>
  );
}
