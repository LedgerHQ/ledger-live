import React, { useId } from "react";
import { Dialog, DialogBody, DialogContent, DialogHeader } from "@ledgerhq/lumen-ui-react";
import { DialogBackgroundToneProvider, DialogTitleIdProvider } from "@shared/ui-info-state/web";
import { useTrackedClose } from "../../hooks/useTrackedClose";

export type OsUpdateSheetSpec = Readonly<{
  content: React.ReactNode;
  hideHeader?: boolean;
}>;

export type OsUpdateStepLayoutSpec = Readonly<{
  screen?: React.ReactNode;
  sheet?: OsUpdateSheetSpec;
}>;

type OsUpdateStepLayoutProps = OsUpdateStepLayoutSpec &
  Readonly<{
    onUserClose: () => void;
    isCloseConfirmationOpen: boolean;
  }>;

/**
 * Renders the state of a step in one modal: its sheet when it has one, its screen otherwise. The
 * modal yields to the close confirmation and comes back.
 */
export function OsUpdateStepLayout({
  screen,
  sheet,
  onUserClose,
  isCloseConfirmationOpen,
}: OsUpdateStepLayoutProps) {
  const isHeaderHidden = sheet?.hideHeader ?? false;
  const titleId = useId();
  const onPressClose = useTrackedClose(onUserClose);

  return (
    <Dialog animated open={!isCloseConfirmationOpen}>
      <DialogContent
        aria-labelledby={titleId}
        aria-describedby={undefined}
        onEscapeKeyDown={event => {
          event.preventDefault();
          onPressClose();
        }}
        onInteractOutside={event => event.preventDefault()}
        data-testid="os-update-step-layout"
      >
        <DialogTitleIdProvider id={titleId}>
          <DialogBackgroundToneProvider>
            <DialogHeader
              className={isHeaderHidden ? "!hidden" : undefined}
              onClose={onPressClose}
            />
            <DialogBody className={isHeaderHidden ? "pt-24" : undefined}>
              {sheet ? sheet.content : screen}
            </DialogBody>
          </DialogBackgroundToneProvider>
        </DialogTitleIdProvider>
      </DialogContent>
    </Dialog>
  );
}
