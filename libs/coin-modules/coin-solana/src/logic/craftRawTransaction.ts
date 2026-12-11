import type { CraftedTransaction } from "@ledgerhq/coin-module-framework/api/index";
import type { Transaction } from "@solana/kit";
import { decodeTransaction, getRecentBlockhash } from "../network/chain/transaction";
import { isRequiredSigner } from "../utils";

export async function craftRawTransaction(
  transaction: string,
  sender?: string,
): Promise<CraftedTransaction> {
  if (!transaction || transaction.trim().length === 0) {
    throw new Error("Empty raw transaction");
  }
  let tx: Transaction;
  try {
    tx = decodeTransaction(Buffer.from(transaction, "base64"));
  } catch {
    throw new Error("Invalid or unsupported raw transaction");
  }

  if (sender && !isRequiredSigner(tx, sender)) {
    throw new Error("Sender is not a signer of the transaction");
  }

  return {
    transaction,
    details: {
      recentBlockhash: getRecentBlockhash(tx),
    },
  };
}
