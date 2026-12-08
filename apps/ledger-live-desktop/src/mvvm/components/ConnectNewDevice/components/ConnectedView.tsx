import React from "react";
import { getProductName } from "@ledgerhq/devices";
import type { DeviceModelId } from "@ledgerhq/types-devices";
import { useTranslation } from "react-i18next";

import type { AnimationTheme } from "../animations";
import { StateLayout } from "./StateLayout";

type ConnectedViewProps = {
  deviceModelId: DeviceModelId;
  theme: AnimationTheme;
};

export function ConnectedView({
  deviceModelId,
  theme,
}: Readonly<ConnectedViewProps>): React.ReactNode {
  const { t } = useTranslation();

  return (
    <StateLayout
      animation="success"
      theme={theme}
      loopAnimation={false}
      title={t("connectNewDevice.connected.title", {
        productName: getProductName(deviceModelId),
      })}
      testID="connect-new-device-connected"
    />
  );
}
