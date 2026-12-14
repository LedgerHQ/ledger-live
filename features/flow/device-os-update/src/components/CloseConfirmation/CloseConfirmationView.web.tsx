import React, { useId } from "react";
import { Dialog, DialogBody, DialogContent, DialogHeader } from "@ledgerhq/lumen-ui-react";
import { DialogTitleIdProvider } from "@shared/ui-info-state/web";
import { CloseConfirmationContent } from "../sheets/CloseConfirmationContent/CloseConfirmationContent";
import type { CloseConfirmationViewProps } from "./useCloseConfirmationViewModel";

export function CloseConfirmationView({
  isOpen,
  onDismiss,
  onPressContinue,
  onPressCancel,
}: Readonly<CloseConfirmationViewProps>) {
  const titleId = useId();

  return (
    <Dialog open={isOpen}>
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
            <CloseConfirmationContent onContinue={onPressContinue} onCancel={onPressCancel} />
          </DialogBody>
        </DialogTitleIdProvider>
      </DialogContent>
    </Dialog>
  );
}
