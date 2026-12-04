import React from "react";
import { funnelTestIds } from "@features/flow-device-onboarding/testing";
import { DeviceActionContent } from "LLM/components/DeviceActionContent";
import { FunnelSheet } from "LLM/features/DeviceOnboarding/components/FunnelSheet";
import type { usePowerOnSheetViewModel } from "./usePowerOnSheetViewModel";

type PowerOnSheetViewProps = ReturnType<typeof usePowerOnSheetViewModel>;

export function PowerOnSheetView({
  deviceModelId,
  deviceName,
  title,
  onQuit,
}: Readonly<PowerOnSheetViewProps>) {
  return (
    <FunnelSheet testID={funnelTestIds.powerOnSheet} onQuit={onQuit}>
      <DeviceActionContent
        action="power-and-unlock"
        deviceModelId={deviceModelId}
        deviceName={deviceName}
        title={title}
      />
    </FunnelSheet>
  );
}
