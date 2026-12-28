import React from "react";
import { Navigate } from "react-router";
import { useOpensDeviceOnboarding } from "../../hooks/useOpensDeviceOnboarding";
import { NANO_ONBOARDING_ROUTE } from "../../utils/routes";
import { SelectDeviceGroupScreen } from "@features/flow-device-onboarding/web";
import { useDeviceOnboardingSelectDeviceViewModel } from "./useDeviceOnboardingSelectDeviceViewModel";

function DeviceOnboardingSelectDeviceScreen() {
  return <SelectDeviceGroupScreen {...useDeviceOnboardingSelectDeviceViewModel()} />;
}

export default function DeviceOnboardingSelectDevice() {
  const isEnabled = useOpensDeviceOnboarding();
  if (!isEnabled) return <Navigate to={NANO_ONBOARDING_ROUTE} replace />;
  return <DeviceOnboardingSelectDeviceScreen />;
}
