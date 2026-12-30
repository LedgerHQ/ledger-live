import React from "react";
import { FlowScreen } from "@features/flow-device-onboarding";
import { ContinueOnDeviceSheet } from "LLM/features/DeviceOnboarding/components/ContinueOnDeviceSheet";
import { WithDeviceOnboardingFlowPorts } from "LLM/features/DeviceOnboarding/ports/WithDeviceOnboardingFlowPorts";
import { useDeviceOnboardingFunnelViewModel } from "./useDeviceOnboardingFunnelViewModel";
import { useFlowModel } from "./useFlowModel";

function FunnelContent() {
  const { continueOnDevice, ...funnel } = useDeviceOnboardingFunnelViewModel();
  const model = useFlowModel(funnel);
  return (
    <>
      <FlowScreen model={model} />
      {continueOnDevice ? <ContinueOnDeviceSheet {...continueOnDevice} /> : null}
    </>
  );
}

export function DeviceOnboardingFunnel() {
  return (
    <WithDeviceOnboardingFlowPorts>
      <FunnelContent />
    </WithDeviceOnboardingFlowPorts>
  );
}
