import React, { useCallback } from "react";
import { useNavigate } from "react-router";
import { PostOnboardingTool, toDebugPath } from "@features/flow-settings-debug";
import { usePostOnboardingToolAdapter } from "./usePostOnboardingToolAdapter";

const FEATURES_AND_FLOWS_PATH = `/settings/${toDebugPath({ kind: "menu", section: "featuresAndFlows" })}`;

/** The post-onboarding tool of the Debug section's Features and flows, on its own Developer page. */
export function PostOnboardingToolScreen() {
  const navigate = useNavigate();
  const port = usePostOnboardingToolAdapter();
  const goBack = useCallback(() => navigate(FEATURES_AND_FLOWS_PATH), [navigate]);

  return (
    <div className="p-24">
      <PostOnboardingTool port={port} onBack={goBack} />
    </div>
  );
}
