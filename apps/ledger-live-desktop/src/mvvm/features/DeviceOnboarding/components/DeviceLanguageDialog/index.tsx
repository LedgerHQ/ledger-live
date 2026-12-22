import React from "react";
import type { DeviceLanguageDialogProps } from "./types";
import { DeviceLanguageDialogView } from "./DeviceLanguageDialogView";
import { useDeviceLanguageDialogViewModel } from "./useDeviceLanguageDialogViewModel";

export { deviceLanguageDialogTestIds } from "./DeviceLanguageDialogView";

export function DeviceLanguageDialog(props: Readonly<DeviceLanguageDialogProps>) {
  return <DeviceLanguageDialogView {...useDeviceLanguageDialogViewModel(props)} />;
}
