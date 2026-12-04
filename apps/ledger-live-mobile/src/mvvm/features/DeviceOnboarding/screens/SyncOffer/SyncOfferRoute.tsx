import React from "react";
import { SyncOfferScreen } from "@features/flow-device-onboarding/native";
import { WithDeviceOnboardingFlowPorts } from "LLM/features/DeviceOnboarding/ports/WithDeviceOnboardingFlowPorts";
import { useSyncOfferRouteViewModel } from "./useSyncOfferRouteViewModel";

export function SyncOfferRoute() {
  const { deviceIntentStepElement, ...props } = useSyncOfferRouteViewModel();
  return (
    <WithDeviceOnboardingFlowPorts>
      <SyncOfferScreen {...props} />
      {deviceIntentStepElement}
    </WithDeviceOnboardingFlowPorts>
  );
}
