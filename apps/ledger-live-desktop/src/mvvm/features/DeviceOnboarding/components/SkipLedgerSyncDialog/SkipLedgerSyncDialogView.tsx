import React from "react";
import { Button, DialogBody, DialogFooter, DialogHeader } from "@ledgerhq/lumen-ui-react";
import { TrackScreen } from "@shared/analytics-react";
import { onboardingPages } from "@features/platform-device-onboarding-analytics";
import { FunnelDialog } from "@features/flow-device-onboarding/web";
import type { SkipLedgerSyncDialogViewProps } from "./types";

export const skipLedgerSyncDialogTestIds = {
  dialog: "device-onboarding-skip-ledger-sync-dialog",
  confirm: "device-onboarding-skip-ledger-sync-confirm",
  goBack: "device-onboarding-skip-ledger-sync-go-back",
} as const;

export function SkipLedgerSyncDialogView({
  isOpen,
  trackingProps,
  ariaLabel,
  title,
  description,
  confirmLabel,
  goBackLabel,
  onDismiss,
  onGoBack,
  onConfirmSkip,
}: SkipLedgerSyncDialogViewProps) {
  return (
    <FunnelDialog
      isOpen={isOpen}
      onClose={onDismiss}
      ariaLabel={ariaLabel}
      testID={skipLedgerSyncDialogTestIds.dialog}
    >
      {trackingProps ? (
        <TrackScreen category={onboardingPages.skipLedgerSyncConfirmation} {...trackingProps} />
      ) : null}
      <DialogHeader density="compact" />
      <DialogBody className="flex flex-col items-center gap-8 px-24 text-center">
        <h2 className="heading-4-semi-bold text-base">{title}</h2>
        <p className="body-2 text-muted">{description}</p>
      </DialogBody>
      <DialogFooter className="flex flex-col gap-16 p-24">
        <Button
          appearance="base"
          size="lg"
          isFull
          onClick={onConfirmSkip}
          data-testid={skipLedgerSyncDialogTestIds.confirm}
        >
          {confirmLabel}
        </Button>
        <Button
          appearance="transparent"
          size="lg"
          isFull
          onClick={onGoBack}
          data-testid={skipLedgerSyncDialogTestIds.goBack}
        >
          {goBackLabel}
        </Button>
      </DialogFooter>
    </FunnelDialog>
  );
}
