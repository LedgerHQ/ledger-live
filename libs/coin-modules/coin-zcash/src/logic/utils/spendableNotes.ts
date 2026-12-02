import type { DecryptedOutput, ShieldedTransaction, SpendableNote } from "../../network/types";

type PoolSelector = (tx: ShieldedTransaction) => DecryptedOutput[] | undefined;

/**
 * Collect all unspent notes with full spending data from the pool selected by
 * `selectOutputs`. Returns only notes that have all spending fields (rseed, cmx,
 * position, etc.).
 */
function collectSpendableNotesFromPool(
  transactions: ShieldedTransaction[],
  selectOutputs: PoolSelector,
): SpendableNote[] {
  const notes: SpendableNote[] = [];
  for (const tx of transactions) {
    for (const [i, n] of (selectOutputs(tx) ?? []).entries()) {
      if (
        n.isSpent !== true &&
        (n.transfer_type === "incoming" || n.transfer_type === "internal") &&
        n.nullifier !== undefined &&
        n.rho !== undefined &&
        n.rseed !== undefined &&
        n.cmx !== undefined &&
        n.position !== undefined &&
        n.recipient !== undefined
      ) {
        notes.push({
          txid: tx.id,
          outputIndex: i,
          nullifier: n.nullifier,
          amount: n.amount,
          rho: n.rho,
          rseed: n.rseed,
          cmx: n.cmx,
          position: n.position,
          recipient: n.recipient,
        });
      }
    }
  }
  return notes;
}

/**
 * Collect all unspent Orchard notes with full spending data.
 * Returns only notes that have all spending fields (rseed, cmx, position, etc.).
 */
export function collectSpendableNotes(transactions: ShieldedTransaction[]): SpendableNote[] {
  return collectSpendableNotesFromPool(transactions, tx => tx.decryptedData?.orchard_outputs);
}

/**
 * Collect all unspent Ironwood notes with full spending data.
 * Returns only notes that have all spending fields (rseed, cmx, position, etc.).
 */
export function collectIronwoodSpendableNotes(
  transactions: ShieldedTransaction[],
): SpendableNote[] {
  return collectSpendableNotesFromPool(transactions, tx => tx.decryptedData?.ironwood_outputs);
}
