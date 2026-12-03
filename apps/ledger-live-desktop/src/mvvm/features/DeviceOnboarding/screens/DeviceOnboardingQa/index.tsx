import React from "react";
import { useNavigate } from "react-router";
import { DeviceOnboardingQaTool } from "@features/flow-settings-debug/web";
import { DeviceOnboardingFunnelPlaceholder } from "./DeviceOnboardingFunnelPlaceholder";
import { useDeviceOnboardingQaToolAdapter } from "./useDeviceOnboardingQaToolAdapter";

export default function DeviceOnboardingQa() {
  const navigate = useNavigate();
  const port = useDeviceOnboardingQaToolAdapter();

  return (
    <DeviceOnboardingQaTool
      port={port}
      renderFunnel={funnel => <DeviceOnboardingFunnelPlaceholder {...funnel} />}
      onBack={() => navigate("/settings/developer")}
    />
  );
}
