import React from "react";
import { FlowScreen } from "@features/flow-device-onboarding";
import { DeviceOnboardingUpdateDialogs } from "../DeviceOnboardingUpdateDialogs";
import { WithDeviceOnboardingFlowPorts } from "../../ports/WithDeviceOnboardingFlowPorts";
import type { DeviceOnboardingFlowHostViewProps } from "./types";

export function DeviceOnboardingFlowHostView({
  model,
  updateDialogs,
}: DeviceOnboardingFlowHostViewProps) {
  return (
    <div className="size-full" data-testid="device-onboarding-flow-host">
      <WithDeviceOnboardingFlowPorts>
        <FlowScreen model={model} />
        {updateDialogs ? (
          <DeviceOnboardingUpdateDialogs
            sessionDevice={updateDialogs.sessionDevice}
            updateFlow={updateDialogs.updateFlow}
          />
        ) : null}
      </WithDeviceOnboardingFlowPorts>
    </div>
  );
}
