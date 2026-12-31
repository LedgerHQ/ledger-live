import type { FeeEstimation, TransactionIntent } from "@ledgerhq/coin-module-framework/api/types";
import { isValidAddress } from "algosdk";
import type { AlgorandContext } from "../config";
import { ALGORAND_DUMMY_ADDRESS } from "../constants";
import type { AlgorandMemo } from "../types";
import { isAsaAsset } from "./common";
import { craftIntent } from "./craftTransaction";

const LARGEST_UINT = BigInt(Number.MAX_SAFE_INTEGER);

export async function estimateFees(
  context: AlgorandContext,
  intent: TransactionIntent<AlgorandMemo>,
): Promise<FeeEstimation> {
  const recipient = isValidAddress(intent.recipient) ? intent.recipient : ALGORAND_DUMMY_ADDRESS;
  const amount =
    intent.useAllAmount && intent.asset.type === "native" ? LARGEST_UINT : intent.amount;
  const asset =
    intent.type === "optIn" && !isAsaAsset(intent.asset)
      ? { type: intent.asset.type, assetReference: LARGEST_UINT.toString() }
      : intent.asset;

  const { fees } = await craftIntent(await context.config(), {
    ...intent,
    recipient,
    amount,
    asset,
  });

  return { value: fees };
}
