import React from "react";
import { Navigate, useNavigate } from "react-router";
import { useFeature } from "@features/platform-feature-flags";
import { DebugToolPage, DeviceOnboardingQaTool } from "@features/flow-settings-debug/web";
import { DeviceOnboardingFunnelPlaceholder } from "./DeviceOnboardingFunnelPlaceholder";
import { useDeviceOnboardingQaToolAdapter } from "./useDeviceOnboardingQaToolAdapter";

export default function DeviceOnboardingQa() {
  const port = useDeviceOnboardingQaToolAdapter();

  return (
    <DeviceOnboardingQaTool
      port={port}
      renderFunnel={funnel => <DeviceOnboardingFunnelPlaceholder {...funnel} />}
    />
  );
}

export function LegacyDeviceOnboardingQaRoute() {
  const navigate = useNavigate();
  const newSettings = useFeature("newSettings");

  if (newSettings?.enabled) return <Navigate to="/settings/debug/deviceOnboarding" replace />;

  return (
    <DebugToolPage
      tool="deviceOnboarding"
      navigation={{ open: () => navigate("/settings/developer") }}
    >
      <DeviceOnboardingQa />
    </DebugToolPage>
  );
}
