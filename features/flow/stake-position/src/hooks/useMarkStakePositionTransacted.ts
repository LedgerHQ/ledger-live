import { useCallback } from "react";
import { useRefreshEarnPositions } from "@domain/api-earn-positions";
import { markStakePositionTransacted } from "../stakePositionTransactions";
import type { StakePositionTransaction } from "../types";

export function useMarkStakePositionTransacted(): (transaction: StakePositionTransaction) => void {
  const refreshEarnPositions = useRefreshEarnPositions();

  return useCallback(
    transaction => {
      markStakePositionTransacted(transaction);
      refreshEarnPositions(transaction.ownerAddress);
    },
    [refreshEarnPositions],
  );
}
