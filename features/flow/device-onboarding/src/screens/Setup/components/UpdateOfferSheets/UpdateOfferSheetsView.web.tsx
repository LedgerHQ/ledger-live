import React, { useEffect, useEffectEvent } from "react";
import { DialogBody, DialogHeader } from "@ledgerhq/lumen-ui-react";
import { InfoState } from "@shared/ui-info-state";
import { DialogBackgroundToneProvider } from "@shared/ui-info-state/web";
import { FunnelDialog } from "../../../../components/FunnelDialog/FunnelDialog";
import { updateOfferTestIds } from "../../../../testIds";
import type { UpdateOfferSheetsViewProps } from "./types";

const ignoreDismissal = () => undefined;

type UpdateDialogProps = Readonly<{
  isOpen: boolean;
  ariaLabel: string;
  testID: string;
  dismissible: boolean;
  onDismiss: () => void;
  onHeaderClose: () => void;
  onOpened: () => void;
  children: React.ReactNode;
}>;

function UpdateDialog({
  isOpen,
  ariaLabel,
  testID,
  dismissible,
  onDismiss,
  onHeaderClose,
  onOpened,
  children,
}: UpdateDialogProps) {
  // onOpened is recreated on every render, so it is read through an event instead of the effect deps:
  // the open is reported once per opening, not on each render while the dialog stays open.
  const reportOpened = useEffectEvent(onOpened);
  useEffect(() => {
    if (isOpen) reportOpened();
  }, [isOpen]);

  return (
    <FunnelDialog
      isOpen={isOpen}
      onClose={onDismiss}
      ariaLabel={ariaLabel}
      testID={testID}
      dismissible={dismissible}
    >
      <DialogBackgroundToneProvider>
        <DialogHeader density="compact" onClose={onHeaderClose} />
        <DialogBody className="flex flex-col px-24 pb-24">{children}</DialogBody>
      </DialogBackgroundToneProvider>
    </FunnelDialog>
  );
}

export function UpdateOfferSheetsView({ offer, skip }: UpdateOfferSheetsViewProps) {
  return (
    <>
      <UpdateDialog
        isOpen={offer.isOpen}
        ariaLabel={offer.title}
        testID={updateOfferTestIds.offerSheet}
        dismissible={false}
        onDismiss={ignoreDismissal}
        onHeaderClose={offer.onClose}
        onOpened={offer.onOpened}
      >
        <InfoState
          preset="info"
          size="hug"
          title={offer.title}
          description={
            <>
              <span className="block">{offer.versions}</span>
              <span className="mt-8 block">{offer.description}</span>
            </>
          }
          primaryCta={{
            label: offer.updateLabel,
            onPress: offer.onUpdate,
            testID: updateOfferTestIds.offerUpdate,
          }}
        />
      </UpdateDialog>
      <UpdateDialog
        isOpen={skip.isOpen}
        ariaLabel={skip.title}
        testID={updateOfferTestIds.skipSheet}
        dismissible={false}
        onDismiss={skip.onDismiss}
        onHeaderClose={skip.onDismiss}
        onOpened={skip.onOpened}
      >
        <InfoState
          preset="info"
          size="hug"
          title={skip.title}
          description={skip.description}
          primaryCta={{
            label: skip.updateLabel,
            onPress: skip.onUpdate,
            testID: updateOfferTestIds.skipUpdate,
          }}
          secondaryCta={{
            label: skip.skipLabel,
            onPress: skip.onSkip,
            testID: updateOfferTestIds.skipConfirm,
          }}
        />
      </UpdateDialog>
    </>
  );
}
