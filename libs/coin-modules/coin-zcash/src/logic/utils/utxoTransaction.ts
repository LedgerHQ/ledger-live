import type { ExplorerTx } from "../../network/explorer";

/**
 * The transaction shape ADR-064's UTXO account module reads from a coin module
 * (`account-module-utxo` `UtxoTransaction`): every input and output, so the
 * account layer interprets it. Declared here, not imported: the account layer is
 * not a dependency of a coin module.
 */
export type UtxoTransactionInput = {
  /** Previous transaction; absent for a coinbase input. */
  txid?: string;
  vout: number;
  address?: string;
  /** Base units, decimal string. */
  value: string;
  sequence?: number;
};

export type UtxoTransactionOutput = { index: number; address?: string; value: string };

export type UtxoTransaction = {
  id: string;
  /** ISO date the network first saw it. */
  receivedAt: string;
  block: { height: number; hash: string; time: string } | null;
  /** Base units, decimal string. */
  fees: string;
  /** Zcash has no replace-by-fee: always `false`. */
  replaceable: boolean;
  inputs: UtxoTransactionInput[];
  outputs: UtxoTransactionOutput[];
};

/** An explorer transaction in that shape. Values transparent only: shielded flows are invisible here. */
export function toUtxoTransaction(tx: ExplorerTx): UtxoTransaction {
  return {
    id: tx.id ?? tx.hash,
    receivedAt: tx.received_at,
    block: tx.block ? { height: tx.block.height, hash: tx.block.hash, time: tx.block.time } : null,
    fees: tx.fees,
    replaceable: false,
    inputs: tx.inputs.map(input => ({
      ...(input.output_hash ? { txid: input.output_hash } : {}),
      vout: input.output_index,
      ...(input.address ? { address: input.address } : {}),
      value: input.value,
      ...(input.sequence !== undefined ? { sequence: input.sequence } : {}),
    })),
    outputs: tx.outputs.map(output => ({
      index: output.output_index,
      ...(output.address ? { address: output.address } : {}),
      value: output.value,
    })),
  };
}
