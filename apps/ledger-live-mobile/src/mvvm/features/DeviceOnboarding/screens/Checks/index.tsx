import React from "react";
import type { Device } from "@ledgerhq/live-common/hw/actions/types";
import type { ChecksScreenProps as FlowChecksScreenProps } from "@features/flow-device-onboarding";
import { ChecksScreen as FlowChecksScreen } from "@features/flow-device-onboarding/native";
import { useExperimental } from "~/experimental";
import { useOpenExperimentalSettings } from "LLM/features/DeviceOnboarding/hooks/useOpenExperimentalSettings";
import { toOnboardingDevice } from "LLM/features/DeviceOnboarding/ports/onboardingDevice";

export type ChecksScreenProps = Omit<
  FlowChecksScreenProps,
  "device" | "hasExperimentalHeader" | "onOpenExperimentalSettings"
> & { device: Device };

export function ChecksScreen({ device, ...props }: ChecksScreenProps) {
  const hasExperimentalHeader = useExperimental();
  const openExperimentalSettings = useOpenExperimentalSettings();

  return (
    <FlowChecksScreen
      {...props}
      device={toOnboardingDevice(device)}
      hasExperimentalHeader={hasExperimentalHeader}
      onOpenExperimentalSettings={openExperimentalSettings}
    />
  );
}
