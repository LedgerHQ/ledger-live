import type { PaySuccessProps } from "./PaySuccess.types";
import type { PaySuccessSummaryRow } from "./PaySuccessSummary";
import type { ContactAvatarProps } from "@features/platform-contacts";

export type PaySuccessViewProps = Pick<
  PaySuccessProps,
  | "recipient"
  | "recipientLabel"
  | "amountFormatted"
  | "canViewTransaction"
  | "onViewTransaction"
  | "onClose"
> &
  Readonly<{
    rows: ReadonlyArray<PaySuccessSummaryRow>;
    meAvatarUrl?: ContactAvatarProps["meAvatarUrl"];
  }>;
