import React, { useId, useState } from "react";
import { Dialog, DialogBody, DialogContent, DialogHeader } from "@ledgerhq/lumen-ui-react";
import { DialogTitleIdProvider } from "@shared/ui-info-state/web";
import { BackupConfirmationContent } from "./BackupConfirmationContent";
import type { BackupBannerConfirmation } from "./useBackupBannerViewModel";

type BackupConfirmationDialogProps = Readonly<{
  confirmation: BackupBannerConfirmation | null;
  onConfirmRestore: () => void;
  onConfirmDelete: () => void;
  onCancel: () => void;
  /** The dialog is closed without a button. */
  onDismiss: () => void;
}>;

export function BackupConfirmationDialog({
  confirmation,
  onConfirmRestore,
  onConfirmDelete,
  onCancel,
  onDismiss,
}: BackupConfirmationDialogProps) {
  const titleId = useId();
  const [kind, setKind] = useState(confirmation);
  if (confirmation && confirmation !== kind) setKind(confirmation);

  return (
    <Dialog open={confirmation !== null}>
      <DialogContent
        aria-labelledby={titleId}
        aria-describedby={undefined}
        onEscapeKeyDown={event => {
          event.preventDefault();
          onDismiss();
        }}
        onInteractOutside={event => event.preventDefault()}
      >
        <DialogTitleIdProvider id={titleId}>
          <DialogHeader className="!hidden" />
          <DialogBody className="pt-24">
            {kind ? (
              <BackupConfirmationContent
                kind={kind}
                onConfirm={kind === "restore" ? onConfirmRestore : onConfirmDelete}
                onCancel={onCancel}
              />
            ) : null}
          </DialogBody>
        </DialogTitleIdProvider>
      </DialogContent>
    </Dialog>
  );
}
