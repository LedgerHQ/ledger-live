import type { Logger } from "@ledgerhq/coin-module-framework/config";
import type { TronCoinConfig } from "../config";
import { getTransactionById, type ChainState } from "../network";
import { TronBroadcastError } from "../types/errors";
import { extractTxAndSignature } from "./broadcast";
import { readIncludedTransaction } from "./includedTransaction";
import { decodeRawData, tronTxIdFromRawDataHex } from "./utils";

/** `expiresAt`: from then on no block can include the transfer, in ms since epoch. */
export type SentTransfer = { txId: string; rawDataHex: string; expiresAt: number };

/** `absent`: the node was asked and doesn't have it. `failed` is final; `unknown` is anything else. */
export type SentTransferOutcome = "succeeded" | "failed" | "absent" | "unknown";

/** Reads what a signed TRC-20 transfer is known by from the payload `combine` returns. */
export function describeSentTransfer(signedTransaction: string): SentTransfer {
  const { rawTx } = extractTxAndSignature(signedTransaction);
  const { expiration } = decodeRawData(rawTx);
  if (typeof expiration !== "number") throw new Error("tron: signed transfer has no expiration");
  return { txId: tronTxIdFromRawDataHex(rawTx), rawDataHex: rawTx, expiresAt: expiration };
}

async function readOutcomeAt(
  logger: Logger,
  config: TronCoinConfig,
  txId: string,
  state: ChainState,
): Promise<"succeeded" | "failed" | "unknown"> {
  const transfer = await readIncludedTransaction(logger, config, txId, state);
  const results = [transfer?.contractRet, transfer?.info.receipt?.result];
  if (results.some(result => result === undefined)) return "unknown";
  return results.every(result => result === "SUCCESS") ? "succeeded" : "failed";
}

/** What became of a transfer handed to the node. */
export async function readSentTransfer(
  logger: Logger,
  config: TronCoinConfig,
  txId: string,
): Promise<SentTransferOutcome> {
  const atHead = await readOutcomeAt(logger, config, txId, "head");
  if (atHead === "succeeded") return "succeeded";
  if (atHead === "failed") {
    const finalized = await readOutcomeAt(logger, config, txId, "finalized");
    return finalized === "failed" ? "failed" : "unknown";
  }
  return (await getTransactionById(logger, config, txId)) ? "unknown" : "absent";
}

/** Codes a node gives for the bytes alone, so no other node can have accepted them. The rest depend
 * on the node's own state. */
const REFUSED_FOR_ITS_BYTES = new Set(["SIGERROR", "TOO_BIG_TRANSACTION_ERROR"]);

/** Whether a broadcast error proves the network can't include the transaction. */
export function isTransferRefused(error: unknown): boolean {
  return (
    error instanceof TronBroadcastError &&
    error.code !== undefined &&
    REFUSED_FOR_ITS_BYTES.has(error.code)
  );
}
