import React from "react";
import type { DeviceModelId } from "@ledgerhq/devices";
import { ledgerToDmkDeviceIdMap } from "@ledgerhq/live-dmk-shared";
import type { UnseededIntroScreenProps } from "@features/flow-device-onboarding";
import { UnseededIntroScreen } from "@features/flow-device-onboarding/native";
import { useFeature } from "@features/platform-feature-flags";
import { useExperimental } from "~/experimental";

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
  const hasExperimentalHeader = useExperimental();

  return (
    <UnseededIntroScreen
      {...props}
      deviceModelId={ledgerToDmkDeviceIdMap[deviceModelId]}
      counterfeitWarningEnabled={counterfeitWarning?.enabled === true}
      hasExperimentalHeader={hasExperimentalHeader}
    />
  );
}
