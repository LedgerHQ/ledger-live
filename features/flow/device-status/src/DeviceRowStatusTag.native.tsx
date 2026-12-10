import React from "react";
import { Tag } from "@ledgerhq/lumen-ui-rnative";
import { useTranslation } from "@shared/i18n";
import type { DeviceStatusRowStatus } from "./DeviceStatus.types";

const APPEARANCES = {
  connected: "success",
  available: "accent-subtle",
  unavailable: "gray",
} as const;

/** The status tag of a device row, in the device status and in the My Wallet device list. */
export function DeviceRowStatusTag({
  status,
  size,
}: Readonly<{ status: DeviceStatusRowStatus; size: "sm" | "md" }>) {
  const { t } = useTranslation();
  return (
    <Tag
      size={size}
      appearance={APPEARANCES[status]}
      label={t(`connectKnownOrNewDevice.status.${status}`)}
    />
  );
}
