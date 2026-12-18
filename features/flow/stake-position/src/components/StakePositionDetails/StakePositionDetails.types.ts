import type { ReactNode } from "react";
import type {
  StakePositionAmount,
  StakePositionApyAppearance,
  StakePositionExitAction,
  StakePositionNotice,
  StakePositionRate,
  StakePositionRewardsHeadline,
  StakePositionState,
} from "../../types";

export type StakePositionDetailsProps = Readonly<{
  ticker: string;
  status: StakePositionState;
  totalRewards?: StakePositionAmount;
  rewardsHeadline?: StakePositionRewardsHeadline;
  currentBalance?: StakePositionAmount;
  /** @platform web */
  initialDepositCrypto?: string;
  /** @platform web */
  initialDepositFiat?: string;
  apy?: StakePositionRate;
  apyAppearance: StakePositionApyAppearance;
  validator?: Readonly<{ name: string; imageUrl?: string }>;
  accountName?: string;
  accountIcon?: ReactNode;
  exitAction: StakePositionExitAction | null;
  isExitActionPending: boolean;
  notice: StakePositionNotice | null;
  showEarnMore: boolean;
  onEarnMore: () => void;
  showReactivate: boolean;
  /** Absent where the host has no flow to delegate again: the button is then not offered. */
  onReactivate?: () => void;
  onSelectExitAction: (action: StakePositionExitAction) => void;
  testID?: string;
}>;
