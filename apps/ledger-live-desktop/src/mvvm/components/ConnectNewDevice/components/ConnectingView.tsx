import React from "react";
import type { Device } from "@ledgerhq/live-dmk-shared";
import { useTranslation } from "react-i18next";

import { TrackDIEScreen } from "LLD/components/DeviceIntentExecutor/components/TrackDIEScreen";
import {
  getTrackingTransport,
  PAGE_CONNECT_DEVICE,
} from "LLD/components/DeviceIntentExecutor/utils/trackDeviceIntent";
import { StateLayout } from "./StateLayout";

type ConnectingViewProps = {
  device: Device;
  /** True while an error dialog shows over the view: its page is sent again once it closes. */
  isBehindErrorDialog: boolean;
  /** Whether the device is not in the known devices. */
  isNewDevice: boolean;
};

export function ConnectingView({
  device,
  isBehindErrorDialog,
  isNewDevice,
}: Readonly<ConnectingViewProps>): React.ReactNode {
  const { t } = useTranslation();

  return (
    <>
      {isBehindErrorDialog ? null : (
        <TrackDIEScreen
          category={PAGE_CONNECT_DEVICE.Connecting}
          modelId={device.deviceModelId}
          transport={getTrackingTransport(device.transport)}
          isNewDevice={isNewDevice}
          refreshSource
        />
      )}
      <StateLayout
        animation="loading"
        loopAnimation
        title={t("connectNewDevice.connecting.title")}
        testID="connect-new-device-connecting"
      />
    </>
  );
}
