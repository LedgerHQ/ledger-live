import type { SkipLedgerSyncSlotProps } from "@features/flow-device-onboarding/web";
import type { TrackingProps } from "@features/platform-device-onboarding-analytics";

export type SkipLedgerSyncDialogProps = SkipLedgerSyncSlotProps;

export type SkipLedgerSyncDialogViewProps = Readonly<{
  isOpen: boolean;
  trackingProps?: TrackingProps;
  ariaLabel: string;
  title: string;
  description: string;
  confirmLabel: string;
  goBackLabel: string;
  onDismiss: () => void;
  onGoBack: () => void;
  onConfirmSkip: () => void;
}>;
