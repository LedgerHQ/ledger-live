import React from "react";
import { DeviceOnboardingQaView } from "./DeviceOnboardingQaView";
import { useDeviceOnboardingQaViewModel } from "./useDeviceOnboardingQaViewModel";

export default function DeviceOnboardingQa() {
  const viewModel = useDeviceOnboardingQaViewModel();
  return <DeviceOnboardingQaView {...viewModel} />;
}
