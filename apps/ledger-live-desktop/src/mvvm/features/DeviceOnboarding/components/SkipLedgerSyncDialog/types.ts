import type { SkipLedgerSyncSlotProps } from "@features/flow-device-onboarding/web";

export type SkipLedgerSyncDialogProps = SkipLedgerSyncSlotProps;

export type SkipLedgerSyncDialogViewProps = Readonly<{
  isOpen: boolean;
  ariaLabel: string;
  title: string;
  description: string;
  confirmLabel: string;
  goBackLabel: string;
  onDismiss: () => void;
  onGoBack: () => void;
  onConfirmSkip: () => void;
}>;
