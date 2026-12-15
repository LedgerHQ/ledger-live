import React from "react";
import { getProductName } from "@ledgerhq/devices";
import type { DeviceModelId } from "@ledgerhq/types-devices";
import { useTranslation } from "react-i18next";

import { StateLayout } from "./StateLayout";

type ConnectedViewProps = {
  deviceModelId: DeviceModelId;
};

export function ConnectedView({ deviceModelId }: Readonly<ConnectedViewProps>): React.ReactNode {
  const { t } = useTranslation();

  return (
    <StateLayout
      animation="success"
      loopAnimation={false}
      title={t("connectNewDevice.connected.title", {
        productName: getProductName(deviceModelId),
      })}
      testID="connect-new-device-connected"
    />
  );
}
