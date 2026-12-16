import React from "react";
import { getProductName } from "@ledgerhq/devices";
import type { Device } from "@ledgerhq/live-dmk-shared";
import { useTranslation } from "react-i18next";

import { TrackDIEScreen } from "LLD/components/DeviceIntentExecutor/components/TrackDIEScreen";
import {
  getTrackingTransport,
  PAGE_CONNECT_DEVICE,
} from "LLD/components/DeviceIntentExecutor/utils/trackDeviceIntent";
import { StateLayout } from "./StateLayout";

type ConnectedViewProps = {
  device: Device;
  /** True while an error dialog shows over the view: its page is sent again once it closes. */
  isBehindErrorDialog: boolean;
  /** Whether the device is not in the known devices. */
  isNewDevice: boolean;
};

export function ConnectedView({
  device,
  isBehindErrorDialog,
  isNewDevice,
}: Readonly<ConnectedViewProps>): React.ReactNode {
  const { t } = useTranslation();

  return (
    <>
      {isBehindErrorDialog ? null : (
        <TrackDIEScreen
          category={PAGE_CONNECT_DEVICE.Connected}
          modelId={device.deviceModelId}
          transport={getTrackingTransport(device.transport)}
          isNewDevice={isNewDevice}
          refreshSource
        />
      )}
      <StateLayout
        animation="success"
        loopAnimation={false}
        title={t("connectNewDevice.connected.title", {
          productName: getProductName(device.deviceModelId),
        })}
        testID="connect-new-device-connected"
      />
    </>
  );
}
