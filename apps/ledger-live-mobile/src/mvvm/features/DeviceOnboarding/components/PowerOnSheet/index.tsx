import React from "react";
import { getDeviceModel } from "@ledgerhq/devices";
import { usePowerOnSheetViewModel } from "@features/flow-device-onboarding";
import { toDeviceActionModelId } from "@features/platform-device-action-content";
import type { DeviceUnlockSheetProps } from "LLM/features/DeviceOnboarding/types";
import { PowerOnSheetView } from "./PowerOnSheetView";

export type PowerOnSheetProps = DeviceUnlockSheetProps & Readonly<{ onQuit: () => void }>;

export function PowerOnSheet({ deviceModelId, deviceName, onQuit }: PowerOnSheetProps) {
  const { productName } = getDeviceModel(deviceModelId);
  const viewProps = usePowerOnSheetViewModel({
    isOpen: true,
    deviceModelId: toDeviceActionModelId(deviceModelId),
    productName,
    deviceName,
    onQuit,
  });

  return <PowerOnSheetView {...viewProps} deviceModelId={deviceModelId} />;
}
