import BigNumber from "bignumber.js";
import { Transaction } from "bitcoinjs-lib";
import { getWalletAccount } from "./getWalletAccount";
import type { Account } from "@ledgerhq/types-live";
import type { Account as WalletAccount } from "@ledgerhq/wallet-btc/account";
import type { IExplorer } from "@ledgerhq/wallet-btc/explorer/types";
import type { TX } from "@ledgerhq/wallet-btc/storage/types";
import { getIncrementalFeeFloorSatVb, scriptToAddress } from "@ledgerhq/wallet-btc/utils";
import type { BitcoinCoinConfig } from "./config";
import { DEFAULT_EXPLORER_BATCH_SIZE, DEFAULT_RBF_MIN_BUMP_RATIO } from "./constants";

const ZERO = new BigNumber(0);
export const RBF_SEQUENCE_THRESHOLD = 0xfffffffe;

/**
 * Returns the set of input outpoints for a tx in "txid-index" format (same as operation.extra.inputs).
 */
export async function getTxInputOutpoints(
  walletAccount: WalletAccount,
  txId: string,
): Promise<Set<string>> {
  const hexTx = await walletAccount.xpub.explorer.getTxHex(txId);
  const tx = Transaction.fromHex(hexTx);
  const out = new Set<string>();
  for (const input of tx.ins) {
    const prevTxId = Buffer.from(Uint8Array.from(input.hash)).reverse().toString("hex");
    out.add(`${prevTxId}-${input.index}`);
  }
  return out;
}

export async function getUtxoValue(
  walletAccount: WalletAccount,
  txid: string,
  index: number,
): Promise<number> {
  const rawHex = await walletAccount.xpub.explorer.getTxHex(txid);
  const tx = Transaction.fromHex(rawHex);
  const output = tx.outs[index];
  if (!output) throw new Error(`Output index ${index} does not exist`);
  return Number(output.value);
}

const MAX_DESCENDANT_ADDRESS_LOOKUPS = 20;

const outputAddresses = (tx: TX): string[] =>
  tx.outputs.flatMap(output => (output.address ? [output.address] : []));

/** Undefined for an output without an address (OP_RETURN). */
const rawOutputAddress = (
  output: Transaction["outs"][number],
  walletAccount: WalletAccount,
): string | undefined => {
  try {
    return scriptToAddress(Buffer.from(output.script), walletAccount.xpub.crypto);
  } catch {
    return undefined;
  }
};

const rawOutputAddresses = (tx: Transaction, walletAccount: WalletAccount): string[] =>
  tx.outs.flatMap(output => rawOutputAddress(output, walletAccount) ?? []);

type PendingSpenders = { spenders: TX[]; complete: boolean };

/** Pending spenders of `txId`'s outputs and their descendants, in any order the explorer lists them. */
async function lookUpPendingSpenders(
  explorer: Pick<IExplorer, "getPendings" | "batchSize">,
  originalAddresses: string[],
  txId: string,
): Promise<PendingSpenders> {
  const spentTxIds = new Set<string>([txId]);
  const lookedUpAddresses = new Set<string>();
  const addressesToLookUp = [...originalAddresses];
  const fetched = new Map<string, TX>();
  const spenders = new Map<string, TX>();
  let complete = true;
  const pageSize = explorer.batchSize ?? DEFAULT_EXPLORER_BATCH_SIZE;

  const collectSpenders = () => {
    let found = true;
    while (found) {
      found = false;
      for (const tx of fetched.values()) {
        if (spenders.has(tx.id)) continue;
        if (!tx.inputs.some(input => input.output_hash && spentTxIds.has(input.output_hash))) {
          continue;
        }
        spenders.set(tx.id, tx);
        spentTxIds.add(tx.id);
        addressesToLookUp.push(...outputAddresses(tx));
        found = true;
      }
    }
  };

  // Each round looks up, in parallel, the addresses the previous round's spenders paid.
  const lookUpRound = async (): Promise<void> => {
    const newAddresses = [...new Set(addressesToLookUp.splice(0))].filter(
      address => !lookedUpAddresses.has(address),
    );
    const round = newAddresses.slice(0, MAX_DESCENDANT_ADDRESS_LOOKUPS - lookedUpAddresses.size);
    if (round.length < newAddresses.length) complete = false;
    if (round.length === 0) return;
    round.forEach(address => lookedUpAddresses.add(address));

    const pendings = await Promise.all(
      round.map(address =>
        Promise.resolve()
          .then(() => explorer.getPendings({ account: 0, index: 0, address }))
          .then(txs => {
            // The explorer sends one page; a full one may leave spenders out.
            if (txs.length >= pageSize) complete = false;
            return txs;
          })
          .catch((): TX[] => {
            complete = false;
            return [];
          }),
      ),
    );
    pendings.flat().forEach(tx => fetched.set(tx.id, tx));
    collectSpenders();
    return lookUpRound();
  };
  await lookUpRound();

  return { spenders: [...spenders.values()], complete };
}

const PENDING_SPENDERS_TTL_MS = 15_000;
const pendingSpendersByExplorer = new WeakMap<
  object,
  Map<string, { expiresAt: number; spenders: Promise<PendingSpenders> }>
>();

/**
 * Shares one lookup per explorer and original tx for a short while, so fee previews don't flood
 * the explorer. `fresh` skips it for the build that gets signed, which sees children broadcast since.
 */
function fetchPendingSpenders(
  explorer: Pick<IExplorer, "getPendings" | "batchSize">,
  originalAddresses: string[],
  txId: string,
  { fresh = false }: { fresh?: boolean } = {},
): Promise<PendingSpenders> {
  let byTxId = pendingSpendersByExplorer.get(explorer);
  if (!byTxId) {
    byTxId = new Map();
    pendingSpendersByExplorer.set(explorer, byTxId);
  }
  const now = Date.now();
  const cached = byTxId.get(txId);
  if (!fresh && cached && cached.expiresAt > now) return cached.spenders;
  const lookup = lookUpPendingSpenders(explorer, originalAddresses, txId);
  const spenders = cached
    ? lookup.then(result =>
        result.complete ? result : withEarlierSpenders(result, cached.spenders),
      )
    : lookup;
  byTxId.set(txId, { expiresAt: now + PENDING_SPENDERS_TTL_MS, spenders });
  return spenders;
}

/** An incomplete lookup keeps the spenders an earlier one found, which storage may not hold. */
async function withEarlierSpenders(
  incomplete: PendingSpenders,
  earlier: Promise<PendingSpenders>,
): Promise<PendingSpenders> {
  const { spenders: earlierSpenders } = await earlier.catch((): PendingSpenders => ({
    spenders: [],
    complete: false,
  }));
  const byId = new Map(earlierSpenders.map(tx => [tx.id, tx]));
  incomplete.spenders.forEach(tx => byId.set(tx.id, tx));
  return { spenders: [...byId.values()], complete: false };
}

type OriginalTxFeeContext = {
  tx: Transaction;
  vsize: number;
  oldFeeSat: BigNumber;
  oldFeeRateSatVb: BigNumber;
  incrementalFeeRateSatVb: BigNumber;
  descendantsFeeSat: BigNumber;
};

const sumValues = (items: Array<{ value: string }>): number =>
  items.reduce((total, item) => total + Number(item.value), 0);

/** The explorer sends `fees` as a string, whatever the `TX` type says. */
const getTxFeeSat = (tx: TX): number => {
  const fees = tx.fees === undefined || tx.fees === null ? Number.NaN : Number(tx.fees);
  if (Number.isFinite(fees)) return fees;
  const feesFromValues = sumValues(tx.inputs) - sumValues(tx.outputs);
  return Number.isFinite(feesFromValues) ? feesFromValues : 0;
};

const spentOutpoints = (tx: TX): string[] =>
  tx.inputs.map(input => `${input.output_hash}-${input.output_index}`);

const rivals = (a: TX, b: TX) =>
  a !== b && spentOutpoints(a).some(outpoint => spentOutpoints(b).includes(outpoint));

const higherFeeFirst = (a: TX, b: TX): number =>
  getTxFeeSat(b) - getTxFeeSat(a) || a.id.localeCompare(b.id);

/** Rivals cannot both be live: parents first, the higher fee wins (BIP125), losers' children go. */
const sumFeesOfLiveDescendants = (descendants: TX[]): number => {
  const byId = new Map(descendants.map(tx => [tx.id, tx]));
  const parentsOf = (tx: TX) =>
    [...new Set(tx.inputs.map(input => input.output_hash))].flatMap(hash =>
      hash && hash !== tx.id && byId.has(hash) ? [hash] : [],
    );
  const live = new Set<string>();
  const decided = new Set<string>();
  const spent = new Set<string>();
  let total = 0;

  const ranked = [...descendants].sort(higherFeeFirst);
  for (;;) {
    const undecided = ranked.filter(tx => !decided.has(tx.id));
    if (undecided.length === 0) break;
    const ready = undecided.filter(tx => parentsOf(tx).every(parent => decided.has(parent)));
    const waitsForNoRival = (tx: TX) =>
      !undecided.some(rival => rivals(rival, tx) && higherFeeFirst(rival, tx) < 0);
    // A cycle of parents, impossible on chain, leaves none ready.
    const tx = ready.find(waitsForNoRival) ?? ready[0] ?? undecided[0];
    decided.add(tx.id);
    const outpoints = spentOutpoints(tx);
    const parentsLive = parentsOf(tx).every(parent => live.has(parent));
    if (!parentsLive || outpoints.some(outpoint => spent.has(outpoint))) continue;
    live.add(tx.id);
    outpoints.forEach(outpoint => spent.add(outpoint));
    total += getTxFeeSat(tx);
  }
  return total;
};

/** Fees of the unconfirmed transactions that a replacement evicts with `txId` (BIP125). */
export function getUnconfirmedDescendantsFeeSat(txs: TX[], txId: string): BigNumber {
  const unconfirmedById = new Map(txs.filter(tx => !tx.block).map(tx => [tx.id, tx]));
  const visited = new Set<string>([txId]);
  const parents = [txId];
  const descendants: TX[] = [];

  for (let parentId = parents.shift(); parentId !== undefined; parentId = parents.shift()) {
    for (const tx of unconfirmedById.values()) {
      if (visited.has(tx.id)) continue;
      if (!tx.inputs.some(input => input.output_hash === parentId)) continue;
      visited.add(tx.id);
      parents.push(tx.id);
      descendants.push(tx);
    }
  }

  return new BigNumber(sumFeesOfLiveDescendants(descendants));
}

export function getMinReplacementFeeSatFromContext({
  vsize,
  oldFeeSat,
  oldFeeRateSatVb,
  incrementalFeeRateSatVb,
  descendantsFeeSat,
}: OriginalTxFeeContext): BigNumber {
  const evictedFeeSat = oldFeeSat.plus(descendantsFeeSat);
  const minNewFeeFromAbsolute = evictedFeeSat.plus(
    incrementalFeeRateSatVb.times(vsize).integerValue(BigNumber.ROUND_CEIL),
  );

  const minNewFeeFromRate = oldFeeRateSatVb
    .plus(incrementalFeeRateSatVb)
    .times(vsize)
    .integerValue(BigNumber.ROUND_CEIL);

  return BigNumber.maximum(minNewFeeFromAbsolute, minNewFeeFromRate);
}

export async function getOriginalTxFeeContext(
  config: BitcoinCoinConfig,
  walletAccount: WalletAccount,
  originalTxId: string,
  {
    withDescendants = true,
    freshDescendants = false,
  }: { withDescendants?: boolean; freshDescendants?: boolean } = {},
): Promise<OriginalTxFeeContext | null> {
  const hexTx = await walletAccount.xpub.explorer.getTxHex(originalTxId);
  const tx = Transaction.fromHex(hexTx);

  const isRbf = tx.ins.some(i => i.sequence < RBF_SEQUENCE_THRESHOLD);
  if (!isRbf) return null;

  const inputValues = await Promise.all(
    tx.ins.map(async input => {
      const txid = Buffer.from(Uint8Array.from(input.hash)).reverse().toString("hex");
      return getUtxoValue(walletAccount, txid, input.index);
    }),
  );

  const totalInputSat = inputValues.reduce((a, b) => a + b, 0);
  const totalOutputSat = tx.outs.reduce((a, o) => a + Number(o.value), 0);

  const oldFeeSatNumber = totalInputSat - totalOutputSat;
  if (oldFeeSatNumber < 0) return null;

  const vsize = tx.virtualSize();
  if (!Number.isFinite(vsize) || vsize <= 0) return null;

  const oldFeeSat = new BigNumber(oldFeeSatNumber);
  const oldFeeRateSatVb = oldFeeSat.div(vsize).integerValue(BigNumber.ROUND_CEIL);
  const incrementalFeeRateSatVb = await getIncrementalFeeFloorSatVb(
    walletAccount.xpub.explorer,
    oldFeeRateSatVb,
    config.fees?.rbfMinBumpRatio ?? DEFAULT_RBF_MIN_BUMP_RATIO,
  );
  if (!withDescendants) {
    return {
      tx,
      vsize,
      oldFeeSat,
      oldFeeRateSatVb,
      incrementalFeeRateSatVb,
      descendantsFeeSat: ZERO,
    };
  }
  const { spenders, complete } = await fetchPendingSpenders(
    walletAccount.xpub.explorer,
    rawOutputAddresses(tx, walletAccount),
    originalTxId,
    { fresh: freshDescendants },
  );
  // Stored pending txs may have left the mempool since the last sync.
  const candidates = complete ? spenders : [...walletAccount.xpub.storage.getTxs(), ...spenders];
  const descendantsFeeSat = getUnconfirmedDescendantsFeeSat(candidates, originalTxId);
  return { tx, vsize, oldFeeSat, oldFeeRateSatVb, incrementalFeeRateSatVb, descendantsFeeSat };
}

export type ReplacementFeeRequirement = {
  /** Minimum total fee of the replacement, in sats. */
  minFeeSat: BigNumber;
  /** Fees of the unconfirmed descendants the replacement evicts with the original, in sats. */
  descendantsFeeSat: BigNumber;
};

export const getReplacementFeeRequirement = async (
  config: BitcoinCoinConfig,
  walletAccount: WalletAccount,
  originalTxId: string,
  { freshDescendants = false }: { freshDescendants?: boolean } = {},
): Promise<ReplacementFeeRequirement> => {
  const ctx = await getOriginalTxFeeContext(config, walletAccount, originalTxId, {
    freshDescendants,
  });
  if (!ctx) return { minFeeSat: ZERO, descendantsFeeSat: ZERO };
  return {
    // RBF requires new total fee strictly greater than old
    minFeeSat: BigNumber.maximum(getMinReplacementFeeSatFromContext(ctx), ctx.oldFeeSat.plus(1)),
    descendantsFeeSat: ctx.descendantsFeeSat,
  };
};

/** Minimum total fee (sats) to replace `originalTxId`; callers take the max over conflicts. */
export const getMinReplacementFeeSat = async (
  config: BitcoinCoinConfig,
  walletAccount: WalletAccount,
  originalTxId: string,
): Promise<BigNumber> => {
  const { minFeeSat } = await getReplacementFeeRequirement(config, walletAccount, originalTxId);
  return minFeeSat;
};

/**
 * Minimum replacement feerate (sat/vB) implied by RBF policy for the original tx.
 * Useful for building a speedup transaction.
 */
export const getMinReplacementFeeRateSatVb = async (
  config: BitcoinCoinConfig,
  {
    account,
    originalTxId,
  }: {
    account: Account;
    originalTxId: string;
  },
): Promise<BigNumber> => {
  const walletAccount = getWalletAccount(account);
  // The descendants' fees go in the replacement's minimum fee, not in its rate.
  const ctx = await getOriginalTxFeeContext(config, walletAccount, originalTxId, {
    withDescendants: false,
  });
  if (!ctx) return ZERO;

  const { vsize, oldFeeRateSatVb } = ctx;
  const minNewFeeSat = getMinReplacementFeeSatFromContext(ctx);

  const minFeeRateSatVb = minNewFeeSat.div(vsize).integerValue(BigNumber.ROUND_CEIL);
  // RBF requires new feerate strictly greater than old; ensure we never return <= old (e.g. when incrementalRelayFee is 0)
  return BigNumber.maximum(minFeeRateSatVb, oldFeeRateSatVb.plus(1));
};
