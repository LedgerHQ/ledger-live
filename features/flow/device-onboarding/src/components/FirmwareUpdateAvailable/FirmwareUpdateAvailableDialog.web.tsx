import React from "react";
import { Button, Spot } from "@ledgerhq/lumen-ui-react";
import { InformationFill } from "@ledgerhq/lumen-ui-react/symbols";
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
      onHeaderClosePressed={onClose}
    >
      <div className="flex flex-col items-center gap-8 text-center">
        <Spot appearance="muted" icon={InformationFill} size={72} className="mb-8" />
        <h2 className="heading-4-semi-bold text-base">{copy.title}</h2>
        <p className="body-2 text-muted">{copy.version}</p>
        <p className="body-2 text-muted">{copy.description}</p>
      </div>
      <Button
        size="lg"
        appearance="base"
        className="mt-24 w-full"
        onClick={onUpdate}
        data-testid="firmware-update-available-dialog-update"
      >
        {copy.updateCta}
      </Button>
    </ChecksDialog>
  );
}
