import React from "react";
import { DeviceActionContent } from "@features/platform-device-action-content";
import { ChecksDialog } from "../ChecksDrawers/ChecksDialog";
import type { DeviceUnlockSheetViewProps } from "./DeviceUnlockSheet.types";

export function DeviceUnlockSheetView({
  isOpen,
  deviceModelId,
  deviceName,
  title,
  description,
  onClose,
  testID,
}: DeviceUnlockSheetViewProps) {
  return (
    <ChecksDialog
      isOpen={isOpen}
      ariaLabel={title}
      testID={testID}
      onDismiss={onClose}
      hideHeader={!onClose}
    >
      <DeviceActionContent
        action="power-and-unlock"
        deviceModelId={deviceModelId}
        deviceName={deviceName}
        title={title}
        description={description}
      />
    </ChecksDialog>
  );
}
