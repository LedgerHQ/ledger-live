import type { UNAVAILABLE_REASON } from "./stakePositionUnavailableReason";

export type StakePositionUnavailableViewProps =
  | Readonly<{ reason: typeof UNAVAILABLE_REASON.loading; text: string; testID?: string }>
  | Readonly<{
      reason: typeof UNAVAILABLE_REASON.notFound | typeof UNAVAILABLE_REASON.error;
      title: string;
      description: string;
      retry?: Readonly<{ label: string; onRetry: () => void }>;
      closeLabel: string;
      onDismiss: () => void;
      testID?: string;
    }>;
