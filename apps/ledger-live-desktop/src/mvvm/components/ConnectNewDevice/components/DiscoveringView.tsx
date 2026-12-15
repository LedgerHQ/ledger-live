import React from "react";
import { Button } from "@ledgerhq/lumen-ui-react";
import type { Device, SelectableDevice } from "@ledgerhq/live-dmk-shared";
import { useDeviceIntentTracking } from "@ledgerhq/live-dmk-shared/react";
import { useTranslation } from "react-i18next";

import { TrackDIEScreen } from "LLD/components/DeviceIntentExecutor/components/TrackDIEScreen";
import {
  CONNECT_DEVICE_BUTTON,
  PAGE_CONNECT_DEVICE,
  trackConnectDeviceButtonClicked,
  trackDeviceSelected,
} from "LLD/components/DeviceIntentExecutor/utils/trackDeviceIntent";
import { SCANNING_MODE } from "../useConnectNewDeviceTracking";
import { DeviceCard } from "./DeviceCard";
import { StateLayout } from "./StateLayout";

type DiscoveringViewProps = {
  devices: Array<SelectableDevice>;
  showDeviceNotFound: boolean;
  onDeviceNotFound?: () => void;
  /** False until discovery runs: the page is sent once it does. */
  isScanning: boolean;
  /** True while an error dialog shows over the view: its page is sent again once it closes. */
  isBehindErrorDialog: boolean;
  checkIsNewDevice: (device: Device) => boolean;
};

export function DiscoveringView({
  devices,
  showDeviceNotFound,
  onDeviceNotFound,
  isScanning,
  isBehindErrorDialog,
  checkIsNewDevice,
}: Readonly<DiscoveringViewProps>): React.ReactNode {
  const { t } = useTranslation();
  const { sourceFlow, analyticsProperties } = useDeviceIntentTracking();

  const onClickDeviceNotFound = onDeviceNotFound
    ? () => {
        trackConnectDeviceButtonClicked({
          sourceFlow,
          button: CONNECT_DEVICE_BUTTON.DeviceNotFound,
          extraProperties: analyticsProperties,
        });
        onDeviceNotFound();
      }
    : undefined;

  const withSelectionTracking = (selectableDevice: SelectableDevice): SelectableDevice =>
    selectableDevice.isAvailable
      ? {
          ...selectableDevice,
          onSelect: () => {
            trackDeviceSelected({
              sourceFlow,
              device: selectableDevice.device,
              extraProperties: {
                ...analyticsProperties,
                isNewDevice: checkIsNewDevice(selectableDevice.device),
              },
            });
            selectableDevice.onSelect();
          },
        }
      : selectableDevice;

  return (
    <StateLayout
      animation="usb"
      loopAnimation
      title={t("connectNewDevice.discovering.title")}
      description={t("connectNewDevice.discovering.description")}
      footer={
        onClickDeviceNotFound ? (
          // Takes its space from the start, so that the content does not move when it shows.
          <div
            className={showDeviceNotFound ? undefined : "invisible"}
            aria-hidden={!showDeviceNotFound}
          >
            <Button appearance="no-background" size="md" onClick={onClickDeviceNotFound}>
              {t("connectNewDevice.discovering.deviceNotFound")}
            </Button>
          </div>
        ) : null
      }
      testID="connect-new-device-discovering"
    >
      {isScanning && !isBehindErrorDialog ? (
        <TrackDIEScreen
          category={PAGE_CONNECT_DEVICE.Discovering}
          scanningMode={SCANNING_MODE}
          refreshSource
        />
      ) : null}
      {devices.length > 0 ? (
        <div className="flex w-full flex-col gap-16">
          {devices.map(selectableDevice => (
            <DeviceCard
              key={selectableDevice.key}
              selectableDevice={withSelectionTracking(selectableDevice)}
            />
          ))}
        </div>
      ) : null}
    </StateLayout>
  );
}
