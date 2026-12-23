import React from "react";
import { FlowScreen } from "@features/flow-device-onboarding";
import { ContinueOnDeviceSheet } from "LLM/features/DeviceOnboarding/components/ContinueOnDeviceSheet";
import { WithDeviceOnboardingFlowPorts } from "LLM/features/DeviceOnboarding/ports/WithDeviceOnboardingFlowPorts";
import { useDeviceOnboardingFunnelViewModel } from "./useDeviceOnboardingFunnelViewModel";
import { useFlowModel } from "./useFlowModel";

function FunnelContent() {
  const model = useFlowModel(useDeviceOnboardingFunnelViewModel());
  if (model.status === "deviceBusy") {
    return <ContinueOnDeviceSheet {...model.continueOnDevice} />;
  }
  return <FlowScreen model={model} />;
}

export function DeviceOnboardingFunnel() {
  return (
    <WithDeviceOnboardingFlowPorts>
      <FunnelContent />
    </WithDeviceOnboardingFlowPorts>
  );
}
