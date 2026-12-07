import React from "react";
import { useLocation, useNavigate } from "react-router";
import { DEVICE_ONBOARDING_QA_ROUTE_PATH } from "../../../routes";
import { SetupPreview } from "./SetupPreview";

type PreviewLocationState = Readonly<{ from?: string }> | null;

export function SetupPreviewRoute() {
  const navigate = useNavigate();
  const { state } = useLocation();
  const from = (state as PreviewLocationState)?.from ?? DEVICE_ONBOARDING_QA_ROUTE_PATH;

  return (
    <div className="absolute inset-0 z-20 flex h-screen w-screen flex-col bg-base">
      <SetupPreview onClose={() => navigate(from)} />
    </div>
  );
}
