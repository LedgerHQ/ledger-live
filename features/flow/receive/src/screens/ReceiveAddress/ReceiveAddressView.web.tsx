import React, { useRef } from "react";
import { Dialog, DialogBody, DialogContent, DialogHeader } from "@ledgerhq/lumen-ui-react";
import { DialogBackgroundToneProvider } from "@shared/ui-info-state/web";
import { AddressActions } from "./components/AddressActions";
import { AddressOptionList } from "./components/AddressOptionList";
import { ReceiveAddressSummary } from "./components/ReceiveAddressSummary";
import { HelpPanel } from "./components/HelpPanel";
import { MemoPanel } from "./components/MemoPanel";
import { ReceiveAddressExtras } from "./components/ReceiveAddressExtras";
import { ReceiveAddressNotices } from "./components/ReceiveAddressNotices";
import { ReceiveAddressUnavailable } from "./components/ReceiveAddressUnavailable";
import { SanctionedAddress } from "./components/SanctionedAddress";
import { ServiceStatusPanel } from "./components/ServiceStatusPanel";
import type { ReceiveAddressViewProps } from "./ReceiveAddressView.types";

function ReceiveAddressFooter({
  actions,
  notices,
  helpCard,
  memoCard,
  isUnavailable,
}: Pick<ReceiveAddressViewProps, "actions" | "notices" | "helpCard" | "memoCard"> & {
  isUnavailable: boolean;
}) {
  return (
    <div className="flex flex-col gap-16">
      {isUnavailable ? null : (
        <>
          <AddressActions actions={actions} />
          <ReceiveAddressNotices notices={notices} />
        </>
      )}
      <ReceiveAddressExtras memoCard={memoCard} helpCard={helpCard} />
    </div>
  );
}

export function ReceiveAddressView({
  title,
  networkLabel,
  isLoading,
  error,
  gate,
  sanctioned,
  addressSelection,
  address,
  actions,
  isVerifying,
  notices,
  serviceStatus,
  helpCard,
  helpPanel,
  memoCard,
  memoPanel,
  onBack,
  onClose,
}: ReceiveAddressViewProps) {
  const isHintOpen = !!actions.verifyHint;
  const isUnavailable = !!error || !!gate || !!sanctioned;
  const sanctionedContent = sanctioned && <SanctionedAddress sanctioned={sanctioned} />;
  // The close button, Escape and a click outside all leave through here, once the hint is answered.
  // Lumen's header close calls its `onClose`, then reports the same close as an open change.
  const isClosingRef = useRef(false);
  const handleOpenChange = (open: boolean) => {
    if (open || isHintOpen || isClosingRef.current) return;
    isClosingRef.current = true;
    queueMicrotask(() => {
      isClosingRef.current = false;
    });
    onClose();
  };
  const keepOpenWhileHint = (event: Event) => {
    if (isHintOpen) event.preventDefault();
  };
  const closeDialog = () => handleOpenChange(false);
  const incidentContent = serviceStatus && (
    <>
      <DialogHeader density="compact" onClose={closeDialog} />
      <DialogBody>
        <ServiceStatusPanel serviceStatus={serviceStatus} />
      </DialogBody>
    </>
  );
  const memoContent = memoPanel && (
    <>
      <DialogHeader density="compact" onBack={memoPanel.onClose} onClose={closeDialog} />
      <DialogBody>
        <MemoPanel memoPanel={memoPanel} />
      </DialogBody>
    </>
  );
  const helpContent = helpPanel && (
    <>
      <DialogHeader
        density="expanded"
        title={helpPanel.title}
        onBack={helpPanel.onClose}
        onClose={closeDialog}
      />
      <DialogBody>
        <HelpPanel helpPanel={helpPanel} />
      </DialogBody>
    </>
  );

  return (
    <Dialog open={!isVerifying} onOpenChange={handleOpenChange} height="fit">
      <DialogContent
        // The network label describes the dialog once known; until then there is no description.
        {...(!networkLabel && { "aria-describedby": undefined })}
        {...(serviceStatus && { "aria-label": serviceStatus.title })}
        data-testid="receive-address"
        onPointerDownOutside={keepOpenWhileHint}
        onInteractOutside={keepOpenWhileHint}
      >
        {isHintOpen ? (
          // Everything but the hint and the tiles steps back while the hint is open.
          <div aria-hidden className="absolute inset-0 z-table-header bg-canvas-overlay" />
        ) : null}
        <DialogBackgroundToneProvider>
          {incidentContent ??
            memoContent ??
            helpContent ??
            (addressSelection ? (
              <>
                <DialogHeader
                  density="expanded"
                  title={addressSelection.title}
                  onClose={closeDialog}
                />
                <DialogBody>
                  <AddressOptionList
                    options={addressSelection.options}
                    onSelect={addressSelection.onSelect}
                  />
                </DialogBody>
              </>
            ) : (
              <>
                <DialogHeader
                  density="compact"
                  title={title}
                  description={networkLabel}
                  onBack={onBack}
                  onClose={closeDialog}
                />
                <DialogBody
                  className={`-mt-8 flex flex-col gap-24 pt-8 ${isHintOpen ? "overflow-visible" : "overflow-y-auto"}`}
                >
                  {sanctionedContent ?? <ReceiveAddressUnavailable error={error} gate={gate} />}
                  {!isUnavailable && (
                    <ReceiveAddressSummary
                      isLoading={isLoading}
                      address={address}
                      copy={actions.copy}
                    />
                  )}
                  <ReceiveAddressFooter
                    actions={actions}
                    notices={notices}
                    helpCard={helpCard}
                    memoCard={memoCard}
                    isUnavailable={isUnavailable}
                  />
                </DialogBody>
              </>
            ))}
        </DialogBackgroundToneProvider>
      </DialogContent>
    </Dialog>
  );
}
