import React from "react";
import { DialogBody, DialogHeader } from "@ledgerhq/lumen-ui-react";
import { DialogBackgroundToneProvider } from "@shared/ui-info-state/web";
import { FunnelDialog } from "../FunnelDialog/FunnelDialog";

const ignoreDismissal = () => undefined;

export type ChecksDialogProps = Readonly<{
  isOpen: boolean;
  ariaLabel: string;
  testID: string;
  /** Escape and the backdrop. Defaults to true. */
  dismissible?: boolean;
  /** Shows the header with its close button. Defaults to `!hideHeader`. */
  showCloseButton?: boolean;
  /** Escape and the backdrop. A dialog without it cannot be dismissed by the user. */
  onDismiss?: () => void;
  /** The header close control. Missing when the dialog has none. */
  onHeaderClosePressed?: () => void;
  /** No header at all: the header always draws a close control, so a dialog with none hides it. */
  hideHeader?: boolean;
  /** True while another funnel dialog is up: this one stays hidden. */
  suspended?: boolean;
  children: React.ReactNode;
}>;

/** The shell of the checks and device action dialogs: header, body and background tone. */
export function ChecksDialog({
  isOpen,
  ariaLabel,
  testID,
  dismissible = true,
  showCloseButton,
  onDismiss = ignoreDismissal,
  onHeaderClosePressed,
  hideHeader = false,
  suspended,
  children,
}: ChecksDialogProps) {
  const hasHeader = showCloseButton ?? !hideHeader;

  return (
    <FunnelDialog
      isOpen={isOpen}
      onClose={onDismiss}
      ariaLabel={ariaLabel}
      testID={testID}
      dismissible={dismissible}
      suspended={suspended}
    >
      <DialogBackgroundToneProvider>
        {hasHeader ? <DialogHeader density="compact" onClose={onHeaderClosePressed} /> : null}
        <DialogBody className={hasHeader ? "flex flex-col px-24 pb-24" : "flex flex-col p-24"}>
          {children}
        </DialogBody>
      </DialogBackgroundToneProvider>
    </FunnelDialog>
  );
}
