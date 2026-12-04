import React from "react";
import type { Device } from "@ledgerhq/live-common/hw/actions/types";
import type { SetupScreenProps as FlowSetupScreenProps } from "@features/flow-device-onboarding";
import { SetupScreen as FlowSetupScreen } from "@features/flow-device-onboarding/native";
import { useExperimental } from "~/experimental";
import { useOpenExperimentalSettings } from "LLM/features/DeviceOnboarding/hooks/useOpenExperimentalSettings";
import { toOnboardingDevice } from "LLM/features/DeviceOnboarding/ports/onboardingDevice";

export type SetupScreenProps = Omit<
  FlowSetupScreenProps,
  "device" | "hasExperimentalHeader" | "onOpenExperimentalSettings"
> & { device: Device };

export function SetupScreen({ device, ...props }: Readonly<SetupScreenProps>) {
  const hasExperimentalHeader = useExperimental();
  const openExperimentalSettings = useOpenExperimentalSettings();

  return (
    <FlowSetupScreen
      {...props}
      device={toOnboardingDevice(device)}
      hasExperimentalHeader={hasExperimentalHeader}
      onOpenExperimentalSettings={openExperimentalSettings}
    />
  );
}
