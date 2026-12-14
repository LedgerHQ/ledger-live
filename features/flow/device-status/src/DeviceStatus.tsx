import React from "react";
import type { DeviceStatusProps } from "./DeviceStatus.types";
import { DeviceStatusView } from "./DeviceStatusView";
import { useDeviceStatusViewModel } from "./useDeviceStatusViewModel";

/** The active device avatar of the top bar, and the status sheet it opens. */
export function DeviceStatus(props: DeviceStatusProps) {
  return <DeviceStatusView {...useDeviceStatusViewModel(props)} />;
}
