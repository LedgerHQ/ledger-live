import React from "react";
import { InfoState } from "@shared/ui-info-state";
import type { FirmwareUpdateAvailableSlotProps } from "../../model/ports";
import { useFirmwareUpdateAvailableCopy } from "../../copy/useFirmwareUpdateAvailableCopy";
import { ChecksDialog } from "../ChecksDrawers/ChecksDialog";

/** The OS update offer of the checks, on desktop. Closing it moves on without declining. */
export function FirmwareUpdateAvailableDialog({
  isOpen,
  onUpdate,
  onClose,
  productName,
  firmwareVersion,
}: FirmwareUpdateAvailableSlotProps) {
  const copy = useFirmwareUpdateAvailableCopy(productName, firmwareVersion);

  return (
    <ChecksDialog
      isOpen={isOpen}
      ariaLabel={copy.title}
      testID="firmware-update-available-dialog"
      onDismiss={onClose}
    >
      <InfoState
        preset="info"
        size="hug"
        title={copy.title}
        description={
          <>
            <span className="block">{copy.version}</span>
            <span className="mt-8 block">{copy.description}</span>
          </>
        }
        primaryCta={{
          label: copy.updateCta,
          onPress: onUpdate,
          testID: "firmware-update-available-dialog-update",
        }}
      />
    </ChecksDialog>
  );
}
