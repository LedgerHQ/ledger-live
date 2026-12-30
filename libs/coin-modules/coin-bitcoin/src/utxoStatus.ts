import type { BitcoinOutput, UtxoStrategy } from "./types";

type UTXOStatus =
  | {
      excluded: true;
      reason: "pickPendingUtxo" | "userExclusion";
    }
  | { excluded: false; reason?: undefined };

/** Transactions spend only confirmed outputs and the account's own unconfirmed change. */
export const isUnconfirmedReceivedUtxo = (utxo: BitcoinOutput): boolean =>
  !utxo.blockHeight && !utxo.isChange;

export const getUTXOStatus = (utxo: BitcoinOutput, utxoStrategy: UtxoStrategy): UTXOStatus => {
  if (isUnconfirmedReceivedUtxo(utxo)) {
    return {
      excluded: true,
      reason: "pickPendingUtxo",
    };
  }
  if (
    utxoStrategy.excludeUTXOs.some(u => u.hash === utxo.hash && u.outputIndex === utxo.outputIndex)
  ) {
    return {
      excluded: true,
      reason: "userExclusion",
    };
  }

  return {
    excluded: false,
  };
};
