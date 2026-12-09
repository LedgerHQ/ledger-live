import React from "react";
import type { PostOnboardingToolProps } from "./PostOnboardingTool.types";
import { PostOnboardingToolView } from "./PostOnboardingToolView";
import { usePostOnboardingToolViewModel } from "./usePostOnboardingToolViewModel";

/** The post-onboarding tool of Features and flows: starts the hub and sets its state. */
export function PostOnboardingTool(props: PostOnboardingToolProps) {
  return <PostOnboardingToolView {...usePostOnboardingToolViewModel(props)} />;
}
