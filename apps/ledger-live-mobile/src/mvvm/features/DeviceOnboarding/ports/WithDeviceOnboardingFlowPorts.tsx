import React, { type ReactNode } from "react";
import { DeviceOnboardingFlowPortsProvider } from "@features/flow-device-onboarding";
import { useDeviceOnboardingFlowPortsAdapter } from "./useDeviceOnboardingFlowPortsAdapter";

export function WithDeviceOnboardingFlowPorts({ children }: Readonly<{ children: ReactNode }>) {
  const ports = useDeviceOnboardingFlowPortsAdapter();
  return (
    <DeviceOnboardingFlowPortsProvider ports={ports}>{children}</DeviceOnboardingFlowPortsProvider>
  );
}
