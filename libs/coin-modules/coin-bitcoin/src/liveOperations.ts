import type { ReplaceableOperation } from "@ledgerhq/wallet-btc/operations";

const COINBASE_TX_HASH = "0".repeat(64);

const isConfirmed = (op: ReplaceableOperation) => typeof op.blockHeight === "number";

const spentTxHash = (outpoint: string) => outpoint.slice(0, outpoint.lastIndexOf("-"));

const toDateMs = (op: ReplaceableOperation) => new Date(op.date).getTime();

const getSpentOutpoints = (op: ReplaceableOperation) =>
  (op.extra?.inputs ?? []).filter(input => spentTxHash(input) !== COINBASE_TX_HASH);

type Tx = {
  hash: string;
  confirmed: boolean;
  reported: boolean;
  height: number;
  dateMs: number;
  outpoints: string[];
};

const strongestFirst = (a: Tx, b: Tx): number => {
  if (a.confirmed !== b.confirmed) return a.confirmed ? -1 : 1;
  if (a.height !== b.height) return b.height - a.height;
  // A rival the explorer stopped reporting was evicted, even if broadcast later.
  if (a.reported !== b.reported) return a.reported ? -1 : 1;
  if (a.dateMs !== b.dateMs) return b.dateMs - a.dateMs;
  if (a.hash === b.hash) return 0;
  return a.hash > b.hash ? -1 : 1;
};

function buildTxs<T extends ReplaceableOperation>(
  operations: T[],
  reportedHashes: ReadonlySet<string>,
): Map<string, Tx> {
  const txs = new Map<string, Tx>();
  for (const op of operations) {
    if (txs.has(op.hash)) continue;
    txs.set(op.hash, {
      hash: op.hash,
      confirmed: isConfirmed(op),
      reported: reportedHashes.has(op.hash),
      height: op.blockHeight ?? -1,
      dateMs: toDateMs(op),
      outpoints: getSpentOutpoints(op),
    });
  }
  return txs;
}

function buildPendingAncestry(txs: Map<string, Tx>): Map<string, Tx[]> {
  const ancestry = new Map<string, Tx[]>();
  const collect = (tx: Tx, visiting: Set<string>): Tx[] => {
    const known = ancestry.get(tx.hash);
    if (known) return known;
    const closure = new Map<string, Tx>([[tx.hash, tx]]);
    visiting.add(tx.hash);
    for (const outpoint of tx.outpoints) {
      const parent = txs.get(spentTxHash(outpoint));
      if (parent && !parent.confirmed && !visiting.has(parent.hash)) {
        collect(parent, visiting).forEach(ancestor => closure.set(ancestor.hash, ancestor));
      }
    }
    visiting.delete(tx.hash);
    const members = [...closure.values()];
    ancestry.set(tx.hash, members);
    return members;
  };
  txs.forEach(tx => {
    if (!tx.confirmed) collect(tx, new Set());
  });
  return ancestry;
}

const spendsTwice = (members: Tx[]): boolean => {
  const outpoints = members.flatMap(member => member.outpoints);
  return outpoints.length !== new Set(outpoints).size;
};

/** Min-heap of ranks: the strongest ready transaction comes out first. */
class RankQueue {
  private readonly heap: number[] = [];

  push(rank: number): void {
    const { heap } = this;
    heap.push(rank);
    for (let child = heap.length - 1; child > 0;) {
      const parent = (child - 1) >> 1;
      if (heap[parent] <= heap[child]) break;
      [heap[parent], heap[child]] = [heap[child], heap[parent]];
      child = parent;
    }
  }

  pop(): number | undefined {
    const { heap } = this;
    const top = heap[0];
    const last = heap.pop();
    if (heap.length === 0 || last === undefined) return top;
    heap[0] = last;
    for (let parent = 0; ;) {
      const left = 2 * parent + 1;
      const right = left + 1;
      let smallest = parent;
      if (left < heap.length && heap[left] < heap[smallest]) smallest = left;
      if (right < heap.length && heap[right] < heap[smallest]) smallest = right;
      if (smallest === parent) break;
      [heap[parent], heap[smallest]] = [heap[smallest], heap[parent]];
      parent = smallest;
    }
    return top;
  }
}

/** Splits operations into history and balance; see liveOperations.unit.test.ts for the rules. */
export function selectLiveOperations<T extends ReplaceableOperation>(
  operations: T[],
  reportedHashes: ReadonlySet<string>,
  accountSpentOutpoints: ReadonlySet<string>,
  now: number,
  expiryMs: number,
): { historyOperations: T[]; balanceOperations: T[]; orphanedHashes: Set<string> } {
  const txs = buildTxs(operations, reportedHashes);
  const ancestry = buildPendingAncestry(txs);
  const ancestryOf = (tx: Tx) => ancestry.get(tx.hash) ?? [tx];
  const parentsOf = (tx: Tx) =>
    [...new Set(tx.outpoints.map(spentTxHash))]
      .filter(hash => hash !== tx.hash)
      .flatMap(hash => txs.get(hash) ?? []);
  const isStale = (tx: Tx) => !tx.confirmed && now > tx.dateMs + expiryMs;
  const isGone = (tx: Tx) => isStale(tx) && !reportedHashes.has(tx.hash);
  const spendsUnknownOwnOutput = (tx: Tx) =>
    tx.outpoints.some(outpoint => {
      const parentHash = spentTxHash(outpoint);
      return (
        accountSpentOutpoints.has(outpoint) &&
        !txs.has(parentHash) &&
        !reportedHashes.has(parentHash)
      );
    });
  const isValid = (tx: Tx) => tx.confirmed || (!isGone(tx) && !spendsUnknownOwnOutput(tx));

  const kept = new Set<string>();
  const settled = new Set<string>();
  const spentByKept = new Set<string>();
  const keep = (tx: Tx) => {
    kept.add(tx.hash);
    tx.outpoints.forEach(outpoint => spentByKept.add(outpoint));
  };
  const conflictsWithKept = (tx: Tx) => tx.outpoints.some(outpoint => spentByKept.has(outpoint));

  const ranked = [...txs.values()].sort(strongestFirst);
  for (const tx of ranked.filter(candidate => candidate.confirmed)) {
    if (!conflictsWithKept(tx)) keep(tx);
    settled.add(tx.hash);
  }

  const pending = ranked.filter(tx => !tx.confirmed);
  const parents = new Map(pending.map(tx => [tx.hash, parentsOf(tx)]));
  const parentsOfPending = (tx: Tx) => parents.get(tx.hash) ?? [];
  const children = new Map<string, Tx[]>();
  const spenders = new Map<string, Tx[]>();
  const unsettledParentCount = new Map<string, number>();
  for (const tx of pending) {
    const pendingParents = parentsOfPending(tx).filter(parent => !parent.confirmed);
    unsettledParentCount.set(tx.hash, pendingParents.length);
    pendingParents.forEach(parent => {
      const siblings = children.get(parent.hash);
      if (siblings) siblings.push(tx);
      else children.set(parent.hash, [tx]);
    });
    tx.outpoints.forEach(outpoint => {
      const sameOutpoint = spenders.get(outpoint);
      if (sameOutpoint) sameOutpoint.push(tx);
      else spenders.set(outpoint, [tx]);
    });
  }
  const rivalsOf = (tx: Tx) =>
    new Set(
      tx.outpoints.flatMap(outpoint => spenders.get(outpoint) ?? []).filter(rival => rival !== tx),
    );

  const keepable = new Map(
    pending.map(tx => [tx.hash, isValid(tx) && !spendsTwice(ancestryOf(tx))]),
  );
  const canBeKept = (tx: Tx) => keepable.get(tx.hash) ?? false;
  const hasStrongerUnsettledRival = (tx: Tx) =>
    [...rivalsOf(tx)].some(
      rival => !settled.has(rival.hash) && canBeKept(rival) && strongestFirst(rival, tx) < 0,
    );

  const ready = new RankQueue();
  pending.forEach((tx, rank) => {
    if (unsettledParentCount.get(tx.hash) === 0) ready.push(rank);
  });
  let strongestUnsettled = 0;
  // Parents first, then the strongest rival, so a descendant never decides a conflict.
  const nextToSettle = (): Tx | undefined => {
    const waitingForRival: number[] = [];
    let next: number | undefined;
    for (let rank = ready.pop(); rank !== undefined; rank = ready.pop()) {
      if (!hasStrongerUnsettledRival(pending[rank])) {
        next = rank;
        break;
      }
      waitingForRival.push(rank);
    }
    if (next === undefined) next = waitingForRival.shift();
    waitingForRival.forEach(rank => ready.push(rank));
    if (next !== undefined) return pending[next];
    // A cycle of parents, impossible on chain, leaves none ready.
    while (strongestUnsettled < pending.length && settled.has(pending[strongestUnsettled].hash)) {
      strongestUnsettled++;
    }
    return pending[strongestUnsettled];
  };
  const rankOf = new Map(pending.map((tx, rank) => [tx.hash, rank]));
  for (let tx = nextToSettle(); tx; tx = nextToSettle()) {
    settled.add(tx.hash);
    for (const child of children.get(tx.hash) ?? []) {
      const remaining = (unsettledParentCount.get(child.hash) ?? 0) - 1;
      unsettledParentCount.set(child.hash, remaining);
      const childRank = rankOf.get(child.hash);
      if (remaining === 0 && !settled.has(child.hash) && childRank !== undefined) {
        ready.push(childRank);
      }
    }
    if (
      isValid(tx) &&
      parentsOfPending(tx).every(parent => kept.has(parent.hash)) &&
      !conflictsWithKept(tx) &&
      !spendsTwice([tx])
    ) {
      keep(tx);
    }
  }

  const orphanedHashes = new Set(
    pending
      .filter(
        tx =>
          !kept.has(tx.hash) &&
          (spendsUnknownOwnOutput(tx) ||
            parentsOfPending(tx).some(parent => !kept.has(parent.hash))),
      )
      .map(tx => tx.hash),
  );
  const confirmedOutpoints = new Set(
    [...txs.values()].filter(tx => tx.confirmed).flatMap(tx => tx.outpoints),
  );
  const shownUntilExpiry = (tx: Tx) =>
    !tx.confirmed &&
    !isStale(tx) &&
    canBeKept(tx) &&
    !orphanedHashes.has(tx.hash) &&
    !tx.outpoints.some(outpoint => confirmedOutpoints.has(outpoint));

  const balanceOperations = operations.filter(op => kept.has(op.hash));
  const historyOperations = operations.filter(op => {
    if (kept.has(op.hash)) return true;
    const tx = txs.get(op.hash);
    return tx !== undefined && shownUntilExpiry(tx);
  });

  return { historyOperations, balanceOperations, orphanedHashes };
}
