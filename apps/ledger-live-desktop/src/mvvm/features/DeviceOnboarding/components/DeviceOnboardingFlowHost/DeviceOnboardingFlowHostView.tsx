import React from "react";
import { FlowScreen } from "@features/flow-device-onboarding";
import { WithDeviceOnboardingFlowPorts } from "../../ports/WithDeviceOnboardingFlowPorts";
import type { DeviceOnboardingFlowHostViewProps } from "./types";

export function DeviceOnboardingFlowHostView({ model }: DeviceOnboardingFlowHostViewProps) {
  return (
    <div className="size-full" data-testid="device-onboarding-flow-host">
      <WithDeviceOnboardingFlowPorts>
        <FlowScreen model={model} />
      </WithDeviceOnboardingFlowPorts>
    </div>
  );
}
