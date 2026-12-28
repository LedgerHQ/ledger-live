import React from "react";
import { ContinueOnDevice } from "LLM/components/DeviceIntentExecutor/components/DeviceGenericStates/ContinueOnDevice";
import type { DeviceUnlockSheetProps } from "../../types";
import { FunnelSheet } from "../FunnelSheet";

export type ContinueOnDeviceSheetProps = DeviceUnlockSheetProps & Readonly<{ onQuit: () => void }>;

export function ContinueOnDeviceSheet({ onQuit, ...device }: ContinueOnDeviceSheetProps) {
  return (
    <FunnelSheet testID="device-onboarding-continue-on-device" onQuit={onQuit}>
      <ContinueOnDevice {...device} />
    </FunnelSheet>
  );
}
