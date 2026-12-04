import { recordStakePositionTransaction } from "./stakePositionTransactions.internals";
import type { StakePositionTransaction } from "./types";

export function markStakePositionTransacted(transaction: StakePositionTransaction): void {
  recordStakePositionTransaction(transaction, Date.now());
}
