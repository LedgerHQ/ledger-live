import type { FeeEstimation, TransactionIntent } from "@ledgerhq/coin-module-framework/api/types";
import { isValidAddress } from "algosdk";
import type { AlgorandContext } from "../config";
import { ALGORAND_DUMMY_ADDRESS } from "../constants";
import { getTransactionParams } from "../network";
import type { AlgorandMemo } from "../types";
import { craftIntent } from "./craftTransaction";

// Single signature size in bytes
const SINGLE_SIGNATURE_SIZE = 71;

// Average transaction size for fee estimation
const AVERAGE_TX_SIZE = 250;

/**
 * Estimate fees for an Algorand transaction
 * @param context - The coin-module context (config + logger)
 * @param txSize - Optional transaction size in bytes (defaults to average)
 * @returns Fee estimation
 */
export async function estimateFees(
  context: AlgorandContext,
  txSize?: number,
): Promise<FeeEstimation> {
  const config = await context.config();
  const params = await getTransactionParams(config);

  const size = txSize ?? AVERAGE_TX_SIZE;
  const suggestedFees = params.fee > 0 ? params.fee * (size + SINGLE_SIGNATURE_SIZE) : 0;
  const fees = Math.max(suggestedFees, params.minFee);

  return {
    value: BigInt(fees),
  };
}

export async function estimateIntentFees(
  context: AlgorandContext,
  intent: TransactionIntent<AlgorandMemo>,
): Promise<FeeEstimation> {
  const config = await context.config();
  const { fee, minFee } = await getTransactionParams(config);
  if (fee === 0) return { value: BigInt(minFee) };

  const recipient = isValidAddress(intent.recipient) ? intent.recipient : ALGORAND_DUMMY_ADDRESS;
  const { fees } = await craftIntent(config, { ...intent, recipient });

  return { value: fees };
}
