import React from "react";
import {
  Button,
  Card,
  CardContent,
  CardContentTitle,
  CardHeader,
  CardLeading,
  CardTrailing,
  Spot,
} from "@ledgerhq/lumen-ui-react";
import type { SelectableDevice } from "@ledgerhq/live-dmk-shared";
import { getProductName } from "@ledgerhq/devices";
import { useTranslation } from "react-i18next";

import { getDeviceIcon } from "LLD/utils/getDeviceIcon";

type DeviceCardProps = {
  selectableDevice: SelectableDevice;
};

export function DeviceCard({ selectableDevice }: Readonly<DeviceCardProps>): React.ReactNode {
  const { t } = useTranslation();
  const { key, device, isAvailable } = selectableDevice;
  const onSelect = selectableDevice.isAvailable ? selectableDevice.onSelect : undefined;
  const deviceName = device.name ?? getProductName(device.deviceModelId);

  return (
    <Card type="info" disabled={!isAvailable} className="w-full">
      <CardHeader>
        <CardLeading>
          <Spot icon={getDeviceIcon(device.deviceModelId)} disabled={!isAvailable} />
          <CardContent>
            <CardContentTitle>{deviceName}</CardContentTitle>
          </CardContent>
        </CardLeading>
        <CardTrailing>
          <Button
            appearance="base"
            size="sm"
            disabled={!isAvailable}
            onClick={onSelect}
            data-testid={`connect-new-device-select-${key}`}
            aria-label={t("connectNewDevice.discovering.selectAriaLabel", { deviceName })}
          >
            {t("connectNewDevice.discovering.select")}
          </Button>
        </CardTrailing>
      </CardHeader>
    </Card>
  );
}
