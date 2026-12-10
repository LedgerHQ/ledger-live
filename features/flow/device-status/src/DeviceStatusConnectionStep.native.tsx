import React from "react";
import { Box, Button, Spinner, Text } from "@ledgerhq/lumen-ui-rnative";
import { useTranslation } from "@shared/i18n";
import type { DeviceStatusConnection } from "./DeviceStatus.types";

export function DeviceStatusConnectionStep({
  connection,
}: Readonly<{ connection: Exclude<DeviceStatusConnection, { type: "idle" }> }>) {
  const { t } = useTranslation();
  if (connection.type === "failed") {
    return (
      <Box lx={{ gap: "s16", paddingVertical: "s24" }}>
        <Text typography="heading4SemiBold" lx={{ color: "base", textAlign: "center" }}>
          {t("deviceStatus.failed.title", { deviceName: connection.deviceName })}
        </Text>
        <Text typography="body2" lx={{ color: "muted", textAlign: "center" }}>
          {t("deviceStatus.failed.description")}
        </Text>
        <Button appearance="base" size="lg" isFull onPress={connection.retry}>
          {t("deviceStatus.failed.retry")}
        </Button>
        <Button appearance="gray" size="lg" isFull onPress={connection.cancel}>
          {t("deviceStatus.cancel")}
        </Button>
      </Box>
    );
  }
  return (
    <Box lx={{ alignItems: "center", gap: "s16", paddingVertical: "s32" }}>
      <Spinner size={32} color="base" />
      <Text typography="heading4SemiBold" lx={{ color: "base", textAlign: "center" }}>
        {t("deviceStatus.connecting.title", { deviceName: connection.deviceName })}
      </Text>
      <Text typography="body2" lx={{ color: "muted", textAlign: "center" }}>
        {t(
          connection.isSearching
            ? "deviceStatus.connecting.searching"
            : "deviceStatus.connecting.unlock",
        )}
      </Text>
      <Button appearance="gray" size="lg" isFull onPress={connection.cancel}>
        {t("deviceStatus.cancel")}
      </Button>
    </Box>
  );
}
