import React from "react";
import { Navigate } from "react-router";
import { useOpensDeviceOnboarding } from "../../hooks/useOpensDeviceOnboarding";
import { NANO_ONBOARDING_ROUTE } from "../../utils/routes";
import { DeviceOnboardingConnectView } from "./DeviceOnboardingConnectView";
import { useDeviceOnboardingConnectViewModel } from "./useDeviceOnboardingConnectViewModel";

function DeviceOnboardingConnectScreen() {
  return <DeviceOnboardingConnectView {...useDeviceOnboardingConnectViewModel()} />;
}

export default function DeviceOnboardingConnect() {
  const isEnabled = useOpensDeviceOnboarding();
  if (!isEnabled) return <Navigate to={NANO_ONBOARDING_ROUTE} replace />;
  return <DeviceOnboardingConnectScreen />;
}
