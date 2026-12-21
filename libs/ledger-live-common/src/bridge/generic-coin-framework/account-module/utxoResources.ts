import BigNumber from "bignumber.js";
import type { Utxo } from "@ledgerhq/account-module-holdings";
import type { BitcoinOutput, BitcoinResources } from "@ledgerhq/coin-bitcoin/types";

function toBitcoinOutput(utxo: Utxo): BitcoinOutput {
  return {
    hash: utxo.txid,
    outputIndex: utxo.vout,
    blockHeight: utxo.height,
    address: utxo.address,
    value: new BigNumber(utxo.value.toString()),
    rbf: utxo.replaceable,
    isChange: utxo.change,
  };
}

/** The account module's unspent outputs, in the shape the bitcoin coin control reads. */
export function bitcoinResourcesOf(utxos: readonly Utxo[]): BitcoinResources {
  return { utxos: utxos.map(toBitcoinOutput) };
}
