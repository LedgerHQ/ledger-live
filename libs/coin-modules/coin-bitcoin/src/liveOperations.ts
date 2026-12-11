import { removeReplaced, type ReplaceableOperation } from "@ledgerhq/wallet-btc/operations";

const NEVER_EXPIRES = Number.POSITIVE_INFINITY;

/**
 * Splits operations into history and balance. An unconfirmed operation past `expiryMs` stays
 * while the explorer still reports it, unless a replacement took its place.
 */
export function selectLiveOperations<T extends ReplaceableOperation>(
  operations: T[],
  reportedPendingHashes: ReadonlySet<string>,
  now: number,
  expiryMs: number,
): { historyOperations: T[]; balanceOperations: T[] } {
  const isStale = (op: T) =>
    typeof op.blockHeight !== "number" && now > new Date(op.date).getTime() + expiryMs;
  const live = operations.filter(op => !isStale(op) || reportedPendingHashes.has(op.hash));

  const balanceOperations = removeReplaced(live, now, true, NEVER_EXPIRES);
  const replacementWinners = new Set(balanceOperations.map(op => op.hash));
  const historyOperations = removeReplaced(live, now, false, NEVER_EXPIRES).filter(
    op => !isStale(op) || replacementWinners.has(op.hash),
  );

  return { historyOperations, balanceOperations };
}
