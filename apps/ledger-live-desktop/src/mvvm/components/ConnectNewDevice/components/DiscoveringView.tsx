import React from "react";
import { Button } from "@ledgerhq/lumen-ui-react";
import type { SelectableDevice } from "@ledgerhq/live-dmk-shared";
import { useTranslation } from "react-i18next";

import type { AnimationTheme } from "../animations";
import { DeviceCard } from "./DeviceCard";
import { StateLayout } from "./StateLayout";

type DiscoveringViewProps = {
  devices: Array<SelectableDevice>;
  showDeviceNotFound: boolean;
  onDeviceNotFound?: () => void;
  theme: AnimationTheme;
};

export function DiscoveringView({
  devices,
  showDeviceNotFound,
  onDeviceNotFound,
  theme,
}: Readonly<DiscoveringViewProps>): React.ReactNode {
  const { t } = useTranslation();

  return (
    <StateLayout
      animation="usb"
      theme={theme}
      loopAnimation
      title={t("connectNewDevice.discovering.title")}
      description={t("connectNewDevice.discovering.description")}
      footer={
        onDeviceNotFound ? (
          // Takes its space from the start, so that the content does not move when it shows.
          <div
            className={showDeviceNotFound ? undefined : "invisible"}
            aria-hidden={!showDeviceNotFound}
          >
            <Button appearance="no-background" size="md" onClick={onDeviceNotFound}>
              {t("connectNewDevice.discovering.deviceNotFound")}
            </Button>
          </div>
        ) : null
      }
      testID="connect-new-device-discovering"
    >
      {devices.length > 0 ? (
        <div className="flex w-full flex-col gap-16">
          {devices.map(selectableDevice => (
            <DeviceCard key={selectableDevice.key} selectableDevice={selectableDevice} />
          ))}
        </div>
      ) : null}
    </StateLayout>
  );
}
