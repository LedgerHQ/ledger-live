import BigNumber from "bignumber.js";
import type { Utxo } from "@ledgerhq/account-module-holdings";
import type { BitcoinOutput, BitcoinResources } from "@ledgerhq/coin-bitcoin/types";
import type { Account } from "@ledgerhq/types-live";
import { storedUtxosOf } from "./host";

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

/**
 * The bitcoin resources of a UTXO account loaded from storage, from its module state: the stored
 * account keeps no copy of its unspent outputs.
 */
export async function storedBitcoinResourcesOf(
  account: Account,
): Promise<BitcoinResources | undefined> {
  const utxos = await storedUtxosOf(account);
  return utxos ? bitcoinResourcesOf(utxos as Utxo[]) : undefined;
}
