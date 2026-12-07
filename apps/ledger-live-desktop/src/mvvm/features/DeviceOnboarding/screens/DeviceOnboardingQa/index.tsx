import React from "react";
import { Navigate, useLocation, useNavigate } from "react-router";
import { useFeature } from "@features/platform-feature-flags";
import { DebugToolPage, DeviceOnboardingQaTool } from "@features/flow-settings-debug/web";
import { DEVICE_ONBOARDING_SETUP_PREVIEW_ROUTE_PATH } from "../../routes";
import { DeviceOnboardingFunnelPlaceholder } from "./DeviceOnboardingFunnelPlaceholder";
import { useDeviceOnboardingQaToolAdapter } from "./useDeviceOnboardingQaToolAdapter";

export default function DeviceOnboardingQa() {
  const port = useDeviceOnboardingQaToolAdapter();
  const navigate = useNavigate();
  const { pathname } = useLocation();

  return (
    <DeviceOnboardingQaTool
      port={port}
      renderFunnel={funnel => <DeviceOnboardingFunnelPlaceholder {...funnel} />}
      onOpenPreview={() =>
        navigate(DEVICE_ONBOARDING_SETUP_PREVIEW_ROUTE_PATH, { state: { from: pathname } })
      }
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
