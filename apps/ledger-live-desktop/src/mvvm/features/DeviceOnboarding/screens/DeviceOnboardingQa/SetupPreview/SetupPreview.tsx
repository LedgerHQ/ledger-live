import React from "react";
import { Dialog, DialogContent } from "@ledgerhq/lumen-ui-react";
import { SetupPreviewView } from "./SetupPreviewView";
import type { SetupPreviewProps } from "./types";
import { useSetupPreviewViewModel } from "./useSetupPreviewViewModel";

export function SetupPreview({ onClose, onCloseAutoFocus }: SetupPreviewProps) {
  const viewModel = useSetupPreviewViewModel({ onClose });

  return (
    <Dialog open onOpenChange={open => !open && onClose()}>
      <DialogContent
        aria-describedby={undefined}
        className="inset-0 size-full max-h-none max-w-none translate-0 animate-none! rounded-none bg-base p-0"
        onCloseAutoFocus={event => {
          if (!onCloseAutoFocus) return;
          event.preventDefault();
          onCloseAutoFocus();
        }}
      >
        <SetupPreviewView {...viewModel} />
      </DialogContent>
    </Dialog>
  );
}
