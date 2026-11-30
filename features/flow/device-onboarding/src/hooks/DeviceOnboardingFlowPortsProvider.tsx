import React, { createContext, useContext, type ReactNode } from "react";
import type { DeviceOnboardingFlowPorts } from "../model/ports";

const DeviceOnboardingFlowPortsContext = createContext<DeviceOnboardingFlowPorts | null>(null);

export function DeviceOnboardingFlowPortsProvider({
  ports,
  children,
}: Readonly<{ ports: DeviceOnboardingFlowPorts; children: ReactNode }>) {
  return (
    <DeviceOnboardingFlowPortsContext.Provider value={ports}>
      {children}
    </DeviceOnboardingFlowPortsContext.Provider>
  );
}

export function useDeviceOnboardingFlowPorts(): DeviceOnboardingFlowPorts {
  const ports = useContext(DeviceOnboardingFlowPortsContext);
  if (!ports) {
    throw new Error(
      "useDeviceOnboardingFlowPorts must be used inside a DeviceOnboardingFlowPortsProvider",
    );
  }
  return ports;
}
