import React from "react";
import { FlowScreen } from "@features/flow-device-onboarding/native";
import { WithDeviceOnboardingFlowPorts } from "LLM/features/DeviceOnboarding/ports/WithDeviceOnboardingFlowPorts";
import { useDeviceOnboardingFunnelViewModel } from "./useDeviceOnboardingFunnelViewModel";
import { useFlowModel } from "./useFlowModel";

function FunnelContent() {
  return <FlowScreen model={useFlowModel(useDeviceOnboardingFunnelViewModel())} />;
}

export function DeviceOnboardingFunnel() {
  return (
    <WithDeviceOnboardingFlowPorts>
      <FunnelContent />
    </WithDeviceOnboardingFlowPorts>
  );
}
