import React from "react";
import { Text } from "@ledgerhq/lumen-ui-rnative";
import { useTranslation } from "@shared/i18n";

const MINUTES_PER_HOUR = 60;

/** When this app session last saw the active device connected (PRD D22). */
export function DeviceStatusConnectedAgo({ minutes }: Readonly<{ minutes: number }>) {
  const { t } = useTranslation();
  const label = (() => {
    if (minutes < 1) return t("deviceStatus.connectedAgo.lessThanAMinute");
    if (minutes < MINUTES_PER_HOUR)
      return t("deviceStatus.connectedAgo.minutes", { count: minutes });
    return t("deviceStatus.connectedAgo.hours", { count: Math.floor(minutes / MINUTES_PER_HOUR) });
  })();
  return (
    <Text
      typography="body3"
      lx={{ color: "muted" }}
      numberOfLines={1}
      testID="device-status-connected-ago"
    >
      {label}
    </Text>
  );
}
