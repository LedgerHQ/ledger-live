import React from "react";
import { DeviceView } from "./DeviceView";
import { useDeviceViewModel, type DeviceProps } from "./useDeviceViewModel";

export default function Device(props: DeviceProps) {
  return <DeviceView {...useDeviceViewModel(props)} />;
}
