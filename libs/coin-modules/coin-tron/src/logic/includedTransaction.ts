import type { Logger } from "@ledgerhq/coin-module-framework/config";
import type { TronCoinConfig } from "../config";
import { getTransactionById, getTransactionInfoById, type ChainState } from "../network";
import type { BlockTransactionAPI, TransactionInfoTronAPI } from "../network/types";

const TX_ID = /^[0-9a-f]{64}$/;

export const normalizeTxId = (id: unknown): string | null => {
  const txId = typeof id === "string" ? id.toLowerCase() : "";
  return TX_ID.test(txId) ? txId : null;
};

export type IncludedTransaction = {
  contractRet: string | undefined;
  transaction: BlockTransactionAPI;
  info: TransactionInfoTronAPI;
  blockHeight: number;
  blockTime: number;
};

/** A transaction a block includes, or null while the node gives no block for it. */
export async function readIncludedTransaction(
  logger: Logger,
  config: TronCoinConfig,
  txId: string,
  state: ChainState,
): Promise<IncludedTransaction | null> {
  const [transaction, info] = await Promise.all([
    getTransactionById(logger, config, txId, state),
    getTransactionInfoById(logger, config, txId, state),
  ]);
  if (!transaction || !info) return null;
  if (normalizeTxId(transaction.txID) !== txId || normalizeTxId(info.id) !== txId) return null;
  const { blockNumber: blockHeight, blockTimeStamp: blockTime } = info;
  if (typeof blockHeight !== "number" || typeof blockTime !== "number") return null;
  const contractRet = transaction.ret?.[0]?.contractRet;
  return { contractRet, transaction, info, blockHeight, blockTime };
}
