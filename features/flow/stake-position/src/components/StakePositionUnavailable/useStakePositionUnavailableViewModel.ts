import { useStakePositionUnavailableLabels } from "../../copy/useStakePositionLabels";
import { UNAVAILABLE_REASON } from "./stakePositionUnavailableReason";
import type { StakePositionUnavailableProps } from "./StakePositionUnavailable.types";
import type { StakePositionUnavailableViewProps } from "./StakePositionUnavailableView.types";

export function useStakePositionUnavailableViewModel({
  reason,
  onDismiss,
  onRetry,
  testID,
}: StakePositionUnavailableProps): StakePositionUnavailableViewProps {
  const labels = useStakePositionUnavailableLabels();

  if (reason === UNAVAILABLE_REASON.loading) return { reason, text: labels.loading, testID };
  if (reason === UNAVAILABLE_REASON.notFound) {
    return {
      reason,
      title: labels.notFoundTitle,
      description: labels.notFoundDescription,
      closeLabel: labels.close,
      onDismiss,
      testID,
    };
  }
  return {
    reason,
    title: labels.errorTitle,
    description: labels.errorDescription,
    retry: onRetry && { label: labels.retry, onRetry },
    closeLabel: labels.close,
    onDismiss,
    testID,
  };
}
