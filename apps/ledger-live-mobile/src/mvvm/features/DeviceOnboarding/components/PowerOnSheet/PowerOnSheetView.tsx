import React from "react";
import type { DeviceModelId } from "@ledgerhq/devices";
import type { PowerOnSheetViewProps } from "@features/flow-device-onboarding";
import { DeviceActionContent } from "LLM/components/DeviceActionContent";
import { FunnelSheet } from "LLM/features/DeviceOnboarding/components/FunnelSheet";

type MobilePowerOnSheetViewProps = Omit<PowerOnSheetViewProps, "deviceModelId"> &
  Readonly<{ deviceModelId: DeviceModelId }>;

export function PowerOnSheetView({
  deviceModelId,
  deviceName,
  title,
  onQuit,
  testID,
}: MobilePowerOnSheetViewProps) {
  return (
    <FunnelSheet testID={testID} onQuit={onQuit}>
      <DeviceActionContent
        action="power-and-unlock"
        deviceModelId={deviceModelId}
        deviceName={deviceName}
        title={title}
      />
    </FunnelSheet>
  );
}
