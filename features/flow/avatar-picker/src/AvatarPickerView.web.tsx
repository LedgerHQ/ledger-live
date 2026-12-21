import React from "react";
import { Button, Dialog, DialogBody, DialogContent, DialogHeader } from "@ledgerhq/lumen-ui-react";
import { TrackScreen } from "@shared/analytics-react";
import { PickerContent } from "./components/PickerContent/PickerContent";
import { AVATAR_SELECTION_PAGE } from "./constants";
import type { AvatarPickerViewProps } from "./AvatarPickerView.types";

export function AvatarPickerView({
  isOpen,
  applyLabel,
  onClose,
  onApply,
  ...content
}: AvatarPickerViewProps) {
  return (
    <Dialog
      open={isOpen}
      onOpenChange={open => {
        if (!open) onClose();
      }}
    >
      <DialogContent data-testid="avatar-picker-dialog">
        <TrackScreen name={AVATAR_SELECTION_PAGE} />
        <DialogHeader density="compact" title={content.title} />
        <DialogBody className="flex flex-col gap-24 px-24 pb-24">
          <PickerContent {...content} />
          <Button
            appearance="base"
            size="lg"
            isFull
            disabled={content.status !== "ready"}
            onClick={onApply}
            data-testid="avatar-picker-apply"
          >
            {applyLabel}
          </Button>
        </DialogBody>
      </DialogContent>
    </Dialog>
  );
}
