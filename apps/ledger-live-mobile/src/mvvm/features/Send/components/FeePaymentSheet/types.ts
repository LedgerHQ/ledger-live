import type { FeePaymentOption } from "@ledgerhq/live-common/flows/send/sponsored/types";

export type FeeResourceLabel = Readonly<{ label: string; description: string }>;

export type FeePaymentSheetViewModel = Readonly<{
  title: string;
  /** Null with no sponsored option left. */
  disclaimer: string | null;
  learnMoreLabel: string;
  onLearnMore: () => void;
  options: readonly FeePaymentOption[];
  resourceLabels: Readonly<{ bandwidth: FeeResourceLabel; energy: FeeResourceLabel }>;
  confirmLabel: string;
  confirmDisabled: boolean;
  onSelect: (id: string) => void;
  onConfirm: () => void;
  onDismiss: () => void;
}>;
