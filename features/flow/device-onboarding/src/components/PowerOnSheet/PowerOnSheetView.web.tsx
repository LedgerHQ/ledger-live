import React from "react";
import { DialogBody, DialogHeader } from "@ledgerhq/lumen-ui-react";
import { DeviceActionContent } from "@features/platform-device-action-content";
import { DialogBackgroundToneProvider } from "@shared/ui-info-state/web";
import { FunnelDialog } from "../FunnelDialog/FunnelDialog";
import type { PowerOnSheetViewProps } from "./PowerOnSheet.types";

const ignoreDismissal = () => undefined;

export function PowerOnSheetView({
  isOpen,
  deviceModelId,
  deviceName,
  title,
  suspended,
  onQuit,
  testID,
}: PowerOnSheetViewProps) {
  return (
    <FunnelDialog
      isOpen={isOpen}
      suspended={suspended}
      onClose={ignoreDismissal}
      ariaLabel={title}
      testID={testID}
    >
      <DialogBackgroundToneProvider>
        <DialogHeader density="compact" onClose={onQuit} />
        <DialogBody className="flex flex-col px-24 pb-24">
          <DeviceActionContent
            action="power-and-unlock"
            deviceModelId={deviceModelId}
            deviceName={deviceName}
            title={title}
          />
        </DialogBody>
      </DialogBackgroundToneProvider>
    </FunnelDialog>
  );
}
