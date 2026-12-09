import { BitcoinAccount } from "@ledgerhq/coin-bitcoin/types";
import { findUtxo } from "./utils";

export function getNewOperation(prev: BitcoinAccount, curr: BitcoinAccount) {
  const previousIds = new Set(prev.operations.map(({ id }) => id));
  const newOperations = curr.operations.filter(({ id }) => !previousIds.has(id));
  expect(curr.operations.length - prev.operations.length).toBe(1);
  expect(newOperations).toHaveLength(1);
  return newOperations[0];
}

export function assertCommonTxProperties(prev: BitcoinAccount, curr: BitcoinAccount) {
  const latestOperation = getNewOperation(prev, curr);
  expect(latestOperation.type).toBe("OUT");
  expect(curr.balance.toFixed()).toBe(prev.balance.minus(latestOperation.value).toFixed());
  return latestOperation;
}

export function assertUtxoExcluded(account: BitcoinAccount, hash: string, outputIndex: number) {
  const utxo = findUtxo(account, hash, outputIndex);
  expect(utxo).toBeDefined();
  expect(utxo!.isChange).toBe(false);
}

export function assertUtxoSpent(
  prev: BitcoinAccount,
  curr: BitcoinAccount,
  hash: string,
  outputIndex: number,
) {
  const wasThere = findUtxo(prev, hash, outputIndex);
  const stillThere = findUtxo(curr, hash, outputIndex);
  expect(wasThere).toBeDefined();
  expect(stillThere).toBeUndefined();
}

export function getNewChangeUtxos(prev: BitcoinAccount, curr: BitcoinAccount) {
  return curr.bitcoinResources.utxos.filter(
    utxo => !findUtxo(prev, utxo.hash, utxo.outputIndex) && utxo.isChange,
  );
}
