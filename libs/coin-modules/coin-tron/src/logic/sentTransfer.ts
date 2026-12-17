import type { Logger } from "@ledgerhq/coin-module-framework/config";
import type { TronCoinConfig } from "../config";
import type { ChainState } from "../network";
import { extractTxAndSignature } from "./broadcast";
import { readIncludedTransaction } from "./includedTransaction";
import { decodeRawData, tronTxIdFromRawDataHex } from "./utils";

/** `expiresAt`: from then on no block can include the transfer, in ms since epoch. */
export type SentTransfer = { txId: string; rawDataHex: string; expiresAt: number };

/** `failed` is final; `unknown` is anything else. */
export type SentTransferOutcome = "succeeded" | "failed" | "unknown";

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
): Promise<SentTransferOutcome> {
  const transfer = await readIncludedTransaction(logger, config, txId, state);
  const results = [transfer?.contractRet, transfer?.info.receipt?.result];
  if (results.includes(undefined)) return "unknown";
  return results.every(result => result === "SUCCESS") ? "succeeded" : "failed";
}

/** What became of a transfer handed to the node. */
export async function readSentTransfer(
  logger: Logger,
  config: TronCoinConfig,
  txId: string,
): Promise<SentTransferOutcome> {
  const atHead = await readOutcomeAt(logger, config, txId, "head").catch(error => {
    logger("tron/energyRent", "sent transfer unreadable at the head", { txId, error });
    return "unknown";
  });
  return atHead === "succeeded" ? "succeeded" : readOutcomeAt(logger, config, txId, "finalized");
}
