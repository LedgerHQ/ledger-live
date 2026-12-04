import React from "react";
import type { OnboardingDevice } from "@features/platform-device-onboarding";
import type { DeviceOnboardingQaToolProps } from "./DeviceOnboardingQaTool.types";
import { DeviceOnboardingQaToolView } from "./DeviceOnboardingQaToolView";
import { useDeviceOnboardingQaToolViewModel } from "./useDeviceOnboardingQaToolViewModel";

/** The device onboarding QA tool of the Debug section, for desktop only. */
export function DeviceOnboardingQaTool<TDevice extends OnboardingDevice>(
  props: DeviceOnboardingQaToolProps<TDevice>,
) {
  return <DeviceOnboardingQaToolView {...useDeviceOnboardingQaToolViewModel(props)} />;
}
