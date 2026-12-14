import React from "react";
import { DeviceOnboardingConnectView } from "./DeviceOnboardingConnectView";
import { useDeviceOnboardingConnectViewModel } from "./useDeviceOnboardingConnectViewModel";

/** The first step of the new device onboarding: connect the device, then run the funnel. */
export default function DeviceOnboardingConnect() {
  return <DeviceOnboardingConnectView {...useDeviceOnboardingConnectViewModel()} />;
}
