import React from "react";
import { ConnectView } from "./ConnectView";
import { useDeviceOnboardingConnectViewModel } from "./useDeviceOnboardingConnectViewModel";

export function DeviceOnboardingConnect() {
  return <ConnectView {...useDeviceOnboardingConnectViewModel()} />;
}
