import type { UnavailableReason } from "./stakePositionUnavailableReason";

export type StakePositionUnavailableProps = Readonly<{
  reason: UnavailableReason;
  onDismiss: () => void;
  onRetry?: () => void;
  testID?: string;
}>;
