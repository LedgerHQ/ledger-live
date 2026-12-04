import type { ReactNode } from "react";
import type { StakePositionExitAction } from "../../types";

export type StakePositionConfirmProps = Readonly<{
  action: StakePositionExitAction;
  ticker: string;
  amount: string;
  validatorName: string;
  accountName?: string;
  errorContent?: ReactNode;
  isPending: boolean;
  isConfirmDisabled: boolean;
  onConfirm: () => void;
  testID?: string;
}>;
