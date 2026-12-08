import React from "react";
import { Dialog, DialogContent } from "@ledgerhq/lumen-ui-react";
import { closeOnDismiss } from "./closeOnDismiss";

export type FunnelDialogProps = Readonly<{
  isOpen: boolean;
  /** Raised when the user dismisses the dialog (Escape or the backdrop). A close control belongs to the content, since some funnel dialogs have none. */
  onClose: () => void;
  /** Names the dialog for assistive technologies. */
  ariaLabel: string;
  /** True while another funnel dialog is up: the dialog stays hidden, like the native sheets. */
  suspended?: boolean;
  children: React.ReactNode;
  testID?: string;
}>;

export function FunnelDialog({
  isOpen,
  onClose,
  ariaLabel,
  suspended = false,
  children,
  testID,
}: FunnelDialogProps) {
  return (
    <Dialog open={isOpen && !suspended} onOpenChange={closeOnDismiss(onClose)}>
      <DialogContent
        aria-label={ariaLabel}
        aria-labelledby={undefined}
        aria-describedby={undefined}
        data-testid={testID}
      >
        {children}
      </DialogContent>
    </Dialog>
  );
}
