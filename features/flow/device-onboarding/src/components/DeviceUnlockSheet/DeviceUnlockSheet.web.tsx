import React from "react";
import type { DeviceUnlockSheetProps } from "./DeviceUnlockSheet.types";
import { DeviceUnlockSheetView } from "./DeviceUnlockSheetView";
import { useDeviceUnlockSheetViewModel } from "./useDeviceUnlockSheetViewModel";

export function DeviceUnlockSheet(props: DeviceUnlockSheetProps) {
  return <DeviceUnlockSheetView {...useDeviceUnlockSheetViewModel(props)} />;
}
