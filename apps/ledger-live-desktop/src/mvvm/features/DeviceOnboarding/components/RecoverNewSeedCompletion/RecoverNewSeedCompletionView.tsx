import React from "react";
import { DeviceOnboardingFlowHostView } from "../DeviceOnboardingFlowHost/DeviceOnboardingFlowHostView";
import type { DeviceOnboardingFlowHostViewProps } from "../DeviceOnboardingFlowHost/types";

export function RecoverNewSeedCompletionView(props: DeviceOnboardingFlowHostViewProps) {
  return (
    <div className="fixed inset-0 z-10 bg-canvas">
      <DeviceOnboardingFlowHostView {...props} />
    </div>
  );
}
