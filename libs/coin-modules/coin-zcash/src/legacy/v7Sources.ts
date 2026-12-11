import type { Account as WalletAccount } from "@ledgerhq/wallet-btc/index";
import type { Outpoint } from "./fixedSelection";

const OVERWINTERED_FLAG = 0x80000000;
const V7_TRANSACTION_VERSION = 7;
const MAX_REMEMBERED_SOURCES = 2_000;

const isV7BySourceTxid = new Map<string, boolean>();

/** True when a raw Zcash transaction is a V7 (ZIP 248) one, read from its header word. */
export function isV7TransactionHex(txHex: string): boolean {
  if (txHex.length < 8) return false;
  const header = Buffer.from(txHex.slice(0, 8), "hex").readUInt32LE(0);
  return (header & ~OVERWINTERED_FLAG) >>> 0 === V7_TRANSACTION_VERSION;
}

async function isV7Source(walletAccount: WalletAccount, txid: string): Promise<boolean> {
  const known = isV7BySourceTxid.get(txid);
  if (known !== undefined) return known;
  const isV7 = isV7TransactionHex(await walletAccount.xpub.explorer.getTxHex(txid));
  if (isV7BySourceTxid.size >= MAX_REMEMBERED_SOURCES) {
    const oldest = isV7BySourceTxid.keys().next();
    if (!oldest.done) isV7BySourceTxid.delete(oldest.value);
  }
  isV7BySourceTxid.set(txid, isV7);
  return isV7;
}

export type SourceClassification = {
  /** Outputs whose source is known not to be a V7 transaction. */
  spendable: Outpoint[];
  /** Outputs funded by a V7 transaction. */
  v7Funded: Outpoint[];
  /** Outputs whose source could not be fetched, so whose version is unknown. */
  unclassified: Outpoint[];
};

/**
 * Sorts the account's unspent outputs by what the Zcash app can spend. It cannot build a trusted
 * input from a V7 source, so a legacy transparent send must leave out both the V7-funded outputs
 * and those whose source is unknown: wallet-btc fetches the source again on its own, and a fetch
 * that succeeds there would let a V7-funded output through.
 */
export async function classifySourceOutpoints(
  walletAccount: WalletAccount,
): Promise<SourceClassification> {
  const { xpub } = walletAccount;
  const addresses = await xpub.getXpubAddresses();
  const unspent = addresses.flatMap(address => xpub.storage.getAddressUnspentUtxos(address) ?? []);
  const sourceTxids = [...new Set(unspent.map(utxo => utxo.output_hash))];
  const checks = await Promise.allSettled(sourceTxids.map(txid => isV7Source(walletAccount, txid)));
  const statusByTxid = new Map(
    sourceTxids.map((txid, index) => {
      const check = checks[index];
      if (check.status === "rejected") return [txid, "unclassified"] as const;
      return [txid, check.value ? "v7Funded" : "spendable"] as const;
    }),
  );
  const outpointsWith = (status: "spendable" | "v7Funded" | "unclassified") =>
    unspent
      .filter(utxo => statusByTxid.get(utxo.output_hash) === status)
      .map(utxo => ({ hash: utxo.output_hash, outputIndex: utxo.output_index }));
  return {
    spendable: outpointsWith("spendable"),
    v7Funded: outpointsWith("v7Funded"),
    unclassified: outpointsWith("unclassified"),
  };
}

/** Forgets every source already classified. For tests. */
export function resetV7SourceCache(): void {
  isV7BySourceTxid.clear();
}
