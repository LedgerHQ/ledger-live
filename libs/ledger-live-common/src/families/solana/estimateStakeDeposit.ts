import type { Account } from "@ledgerhq/types-live";
import type { StakeDepositEstimate } from "../../coin-modules/types";
import {
  estimateSolanaStakeDepositMax,
  SolanaStakeDepositEstimateError,
} from "./stakeDepositEstimate";

export default async function estimateStakeDeposit(
  account: Account,
): Promise<StakeDepositEstimate> {
  try {
    return { kind: "estimated", maxAmount: await estimateSolanaStakeDepositMax(account) };
  } catch (error) {
    if (error instanceof SolanaStakeDepositEstimateError) {
      return { kind: "unavailable", reason: error.reason };
    }
    throw error;
  }
}
