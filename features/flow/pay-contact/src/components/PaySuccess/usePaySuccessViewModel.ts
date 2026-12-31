import { useMyAvatarUrl } from "@features/platform-avatar";
import type { PaySuccessProps } from "./PaySuccess.types";
import type { PaySuccessViewProps } from "./PaySuccessView.types";
import { usePaySuccessSummaryRows } from "./usePaySuccessSummaryRows";

export function usePaySuccessViewModel({
  recipient,
  recipientLabel,
  amountFormatted,
  fromAccountName,
  networkIcon,
  estimatedTime,
  canViewTransaction,
  onViewTransaction,
  onClose,
}: PaySuccessProps): PaySuccessViewProps {
  const rows = usePaySuccessSummaryRows({
    amountFormatted,
    estimatedTime,
    fromAccountName,
    networkIcon,
  });
  const meAvatarUrl = useMyAvatarUrl();

  return {
    recipient,
    recipientLabel,
    amountFormatted,
    rows,
    meAvatarUrl,
    canViewTransaction,
    onViewTransaction,
    onClose,
  };
}
