import React, { useRef, useState } from "react";
import { Navigate, useNavigate } from "react-router";
import { useFeature } from "@features/platform-feature-flags";
import { DebugToolPage, DeviceOnboardingQaTool } from "@features/flow-settings-debug/web";
import { DeviceOnboardingFunnel } from "../Funnel/DeviceOnboardingFunnel";
import { SetupPreview } from "./SetupPreview/SetupPreview";
import { useDeviceOnboardingQaToolAdapter } from "./useDeviceOnboardingQaToolAdapter";

export default function DeviceOnboardingQa() {
  const port = useDeviceOnboardingQaToolAdapter();
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const previewTrigger = useRef<HTMLElement | null>(null);

  const openPreview = () => {
    const activeElement = document.activeElement;
    previewTrigger.current = activeElement instanceof HTMLElement ? activeElement : null;
    setIsPreviewOpen(true);
  };

  return (
    <>
      <DeviceOnboardingQaTool
        port={port}
        renderFunnel={(funnel, host) => (
          <DeviceOnboardingFunnel {...funnel} host={host} showQaStatus />
        )}
        onOpenPreview={openPreview}
      />
      {isPreviewOpen ? (
        <SetupPreview
          onClose={() => setIsPreviewOpen(false)}
          onCloseAutoFocus={() => previewTrigger.current?.focus()}
        />
      ) : null}
    </>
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
