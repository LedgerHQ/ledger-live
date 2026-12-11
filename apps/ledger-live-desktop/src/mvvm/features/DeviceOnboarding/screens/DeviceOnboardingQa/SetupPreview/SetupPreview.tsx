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
        className="inset-0 z-dialog-overlay! size-full max-h-none max-w-none translate-none animate-none! rounded-none bg-base p-0"
        onCloseAutoFocus={event => {
          if (event.target instanceof HTMLElement && event.target.isConnected) {
            event.preventDefault();
            return;
          }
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
