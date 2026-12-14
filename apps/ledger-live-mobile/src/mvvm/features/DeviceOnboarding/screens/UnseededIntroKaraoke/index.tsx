import React from "react";
import type { DeviceModelId } from "@ledgerhq/devices";
import { ledgerToDmkDeviceIdMap } from "@ledgerhq/live-dmk-shared";
import type { UnseededIntroScreenProps } from "@features/flow-device-onboarding";
import { UnseededIntroScreen } from "@features/flow-device-onboarding/native";
import { useFeature } from "@features/platform-feature-flags";
import { useIsExperimentalHeaderVisible } from "LLM/features/Settings/components/ExperimentalHeader";

export type UnseededIntroKaraokeScreenProps = Readonly<
  Omit<
    UnseededIntroScreenProps,
    "deviceModelId" | "counterfeitWarningEnabled" | "hasExperimentalHeader"
  > & { deviceModelId: DeviceModelId }
>;

export function UnseededIntroKaraokeScreen({
  deviceModelId,
  ...props
}: UnseededIntroKaraokeScreenProps) {
  const counterfeitWarning = useFeature("lwmOnboardingCounterfeitWarning");
  const hasExperimentalHeader = useIsExperimentalHeaderVisible();

  return (
    <UnseededIntroScreen
      {...props}
      deviceModelId={ledgerToDmkDeviceIdMap[deviceModelId]}
      counterfeitWarningEnabled={counterfeitWarning?.enabled === true}
      hasExperimentalHeader={hasExperimentalHeader}
    />
  );
}
