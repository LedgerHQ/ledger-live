import type { ReactNode } from "react";
import type { StakePositionExitAction } from "../../types";

export type StakePositionResultProps =
  | Readonly<{
      outcome: "success";
      action: StakePositionExitAction;
      ticker: string;
      onViewTransaction?: () => void;
      testID?: string;
    }>
  | Readonly<{
      outcome: "failure";
      errorDescription?: ReactNode;
      isSigned: boolean;
      onRetry: () => void;
      testID?: string;
    }>;
