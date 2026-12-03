import type { Account } from "@ledgerhq/types-live";
import type { ShownStakePosition, ShownStakePositionRequest } from "@features/flow-stake-position";

/** What the global stake position dialog hands to the content a coin family provides. */
export type StakePositionDialogContentProps<A extends Account> = {
  account: A;
  isInWallet: boolean;
  request: ShownStakePositionRequest;
  phase: ShownStakePosition["phase"];
  onEarnMore: () => void;
};
