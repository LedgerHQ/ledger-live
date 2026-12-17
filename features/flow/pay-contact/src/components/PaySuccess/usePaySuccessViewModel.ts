import { useMyAvatarUrl } from "@features/platform-avatar";
import type { PaySuccessProps, PaySuccessViewProps } from "./PaySuccess.types";
import { usePaySuccessSummaryRows } from "./usePaySuccessSummaryRows";

export function usePaySuccessViewModel({
  fromAccountName,
  networkIcon,
  estimatedTime,
  ...props
}: PaySuccessProps): PaySuccessViewProps {
  const meAvatarUrl = useMyAvatarUrl();
  const rows = usePaySuccessSummaryRows({
    amountFormatted: props.amountFormatted,
    estimatedTime,
    fromAccountName,
    networkIcon,
  });

  return { ...props, rows, meAvatarUrl };
}
