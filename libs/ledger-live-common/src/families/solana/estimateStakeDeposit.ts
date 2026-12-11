import type { Account } from "@ledgerhq/types-live";
import type { StakeDepositEstimate } from "../../coin-modules/types";
import {
  estimateSolanaStakeDepositMax,
  type SolanaStakeDepositEstimateError,
} from "./stakeDepositEstimate";

function isStakeDepositEstimateError(error: unknown): error is SolanaStakeDepositEstimateError {
  return error instanceof Error && error.name === "SolanaStakeDepositEstimateError";
}

export default async function estimateStakeDeposit(
  account: Account,
): Promise<StakeDepositEstimate> {
  try {
    return { kind: "estimated", maxAmount: await estimateSolanaStakeDepositMax(account) };
  } catch (error) {
    if (isStakeDepositEstimateError(error)) {
      return { kind: "unavailable", reason: error.reason };
    }
    throw error;
  }
}
