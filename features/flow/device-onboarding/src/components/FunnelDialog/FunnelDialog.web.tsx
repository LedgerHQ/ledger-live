import React from "react";
import { Dialog, DialogContent } from "@ledgerhq/lumen-ui-react";
import { closeOnDismiss } from "./closeOnDismiss";

export type FunnelDialogProps = Readonly<{
  isOpen: boolean;
  /** Raised when the user dismisses the dialog (Escape or the backdrop). A close control belongs to the content, since some funnel dialogs have none. */
  onClose: () => void;
  /** Names the dialog for assistive technologies. */
  ariaLabel: string;
  /** False keeps the dialog open on Escape and on a click outside: only its own controls close it. */
  dismissible?: boolean;
  /** True while another funnel dialog is up: the dialog stays hidden, like the native sheets. */
  suspended?: boolean;
  /** Takes over the focus the dialog gives back when it closes. */
  onCloseAutoFocus?: () => void;
  children: React.ReactNode;
  testID?: string;
}>;

export function FunnelDialog({
  isOpen,
  onClose,
  ariaLabel,
  dismissible = true,
  suspended = false,
  onCloseAutoFocus,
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
        onEscapeKeyDown={dismissible ? undefined : event => event.preventDefault()}
        onInteractOutside={dismissible ? undefined : event => event.preventDefault()}
        onCloseAutoFocus={event => {
          if (!onCloseAutoFocus) return;
          event.preventDefault();
          onCloseAutoFocus();
        }}
      >
        {children}
      </DialogContent>
    </Dialog>
  );
}
