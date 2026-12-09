import React from "react";
import { DeviceOnboardingDebugView } from "./DeviceOnboardingDebugView";
import { useDeviceOnboardingDebugViewModel } from "./useDeviceOnboardingDebugViewModel";
import { WithDeviceOnboardingFlowPorts } from "LLM/features/DeviceOnboarding/ports/WithDeviceOnboardingFlowPorts";

export default function DeviceOnboardingDebug() {
  const viewModel = useDeviceOnboardingDebugViewModel();
  return (
    <WithDeviceOnboardingFlowPorts>
      <DeviceOnboardingDebugView {...viewModel} />
    </WithDeviceOnboardingFlowPorts>
  );
}
