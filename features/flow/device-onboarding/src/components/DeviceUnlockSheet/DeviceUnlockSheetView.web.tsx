import React from "react";
import { DialogBody } from "@ledgerhq/lumen-ui-react";
import { DeviceActionContent } from "@features/platform-device-action-content";
import { DialogBackgroundToneProvider } from "@shared/ui-info-state/web";
import { FunnelDialog } from "../FunnelDialog/FunnelDialog";
import type { DeviceUnlockSheetViewProps } from "./DeviceUnlockSheet.types";

const ignoreDismissal = () => undefined;

export function DeviceUnlockSheetView({
  isOpen,
  deviceModelId,
  deviceName,
  title,
  description,
  testID,
}: DeviceUnlockSheetViewProps) {
  return (
    <FunnelDialog isOpen={isOpen} onClose={ignoreDismissal} ariaLabel={title} testID={testID}>
      <DialogBackgroundToneProvider>
        <DialogBody className="flex flex-col px-24 py-24">
          <DeviceActionContent
            action="power-and-unlock"
            deviceModelId={deviceModelId}
            deviceName={deviceName}
            title={title}
            description={description}
          />
        </DialogBody>
      </DialogBackgroundToneProvider>
    </FunnelDialog>
  );
}
