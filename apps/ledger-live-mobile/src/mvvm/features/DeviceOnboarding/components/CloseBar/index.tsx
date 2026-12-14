import React from "react";
import type { DeviceOnboardingCloseBarProps } from "@features/flow-device-onboarding";
import { DeviceOnboardingCloseBar as FlowCloseBar } from "@features/flow-device-onboarding/native";
import { useIsExperimentalHeaderVisible } from "LLM/features/Settings/components/ExperimentalHeader";

export function DeviceOnboardingCloseBar(
  props: Omit<DeviceOnboardingCloseBarProps, "hasExperimentalHeader">,
) {
  return <FlowCloseBar {...props} hasExperimentalHeader={useIsExperimentalHeaderVisible()} />;
}
