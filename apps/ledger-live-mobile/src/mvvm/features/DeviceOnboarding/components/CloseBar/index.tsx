import React from "react";
import type { DeviceOnboardingCloseBarProps } from "@features/flow-device-onboarding";
import { DeviceOnboardingCloseBar as FlowCloseBar } from "@features/flow-device-onboarding/native";
import { useExperimental } from "~/experimental";

export function DeviceOnboardingCloseBar(
  props: Omit<DeviceOnboardingCloseBarProps, "hasExperimentalHeader">,
) {
  return <FlowCloseBar {...props} hasExperimentalHeader={useExperimental()} />;
}
