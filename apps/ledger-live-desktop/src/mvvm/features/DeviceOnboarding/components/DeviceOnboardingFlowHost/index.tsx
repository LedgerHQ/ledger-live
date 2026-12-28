import React from "react";
import { DeviceOnboardingFlowHostView } from "./DeviceOnboardingFlowHostView";
import type { DeviceOnboardingFlowHostProps } from "./types";
import { useDeviceOnboardingFlowHostViewModel } from "./useDeviceOnboardingFlowHostViewModel";

export function DeviceOnboardingFlowHost(props: DeviceOnboardingFlowHostProps) {
  return <DeviceOnboardingFlowHostView {...useDeviceOnboardingFlowHostViewModel(props)} />;
}

export type { DeviceOnboardingFlowHostProps } from "./types";
