import type { Account, Operation, SwapOperation, TokenAccount } from "@ledgerhq/types-live";

/**
 * Whether the swap history changed in what is saved: a swap added or removed, or an existing one
 * with a new status, final amount or anchoring operation (a perps withdraw gets its payout tx).
 */
function swapHistoryChanged(
  prev: SwapOperation[] | undefined,
  next: SwapOperation[] | undefined,
): boolean {
  if (prev === next) return false;
  if ((prev?.length ?? 0) !== (next?.length ?? 0)) return true;
  return (prev ?? []).some((p, i) => {
    const n = next?.[i];
    return (
      !n ||
      p.swapId !== n.swapId ||
      p.status !== n.status ||
      p.operationId !== n.operationId ||
      p.finalAmount?.toString() !== n.finalAmount?.toString()
    );
  });
}

const CANTON_PERSISTED_KEYS = [
  "nativeInstrumentAdmin",
  "scanCheckpoint",
  "replayTransactions",
  "hash",
  "height",
];

/** Canton: the DSO party that tells native CC offers apart, and where the history is read from. */
const cantonPersistedResources = (account: Account): string | undefined =>
  "cantonResources" in account
    ? JSON.stringify(account.cantonResources, CANTON_PERSISTED_KEYS)
    : undefined;

const CARDANO_PERSISTED_KEYS = [
  "delegation",
  "dRepHex",
  "dRepRetired",
  "dRepRegisteredAt",
  "utxoModelVersion",
];

/** Cardano: the status of the delegated DRep, and the version of the last full history replay. */
const cardanoPersistedResources = (account: Account): string | undefined =>
  "cardanoResources" in account
    ? JSON.stringify(account.cardanoResources, CARDANO_PERSISTED_KEYS)
    : undefined;

/**
 * As many operations, one replaced or re-read with a new fee or outcome: the counts do not tell, so
 * the id and the two fields a re-read can change are compared by index. The same list, unchanged,
 * is not walked.
 */
function operationsChanged(prev: Account, next: Account): boolean {
  if (prev.operations === next.operations) return false;
  return prev.operations.some((op, index) => {
    const other = next.operations[index];
    return (
      op.id !== other?.id ||
      op.hasFailed !== other.hasFailed ||
      (op.fee !== other.fee && !op.fee?.eq(other.fee))
    );
  });
}

/**
 * Returns true when something that is persisted and user-visible (or structurally
 * relevant) changed between prev and next. Used to decide if an account is worth
 * re-saving to app.json / mmkv. Ignores lastSyncDate and other in-memory-only fields.
 */
export function accountPersistedStateChanged(prev: Account, next: Account): boolean {
  // critical fields that reflect changes
  if (prev.id !== next.id) return true;
  if (prev.syncHash !== next.syncHash) return true;

  // balances
  if (!prev.balance.eq(next.balance) || !prev.spendableBalance.eq(next.spendableBalance)) {
    return true;
  }

  // operations
  if (
    prev.operationsCount !== next.operationsCount ||
    prev.operations.length !== next.operations.length ||
    pendingOperationsChanged(prev.pendingOperations, next.pendingOperations)
  ) {
    return true;
  }

  if (operationsChanged(prev, next)) return true;

  // swap history
  if (swapHistoryChanged(prev.swapHistory, next.swapHistory)) return true;
  if ((prev.sellOperationIds?.length ?? 0) !== (next.sellOperationIds?.length ?? 0)) return true;

  // zcash private info (or any account with privateInfo)
  const prevPrivateInfo =
    "privateInfo" in prev ? (prev as { privateInfo?: any }).privateInfo : null;
  const nextPrivateInfo =
    "privateInfo" in next ? (next as { privateInfo?: any }).privateInfo : null;
  if (prevPrivateInfo || nextPrivateInfo) {
    if (!prevPrivateInfo || !nextPrivateInfo) return true;
    if (prevPrivateInfo.ufvk !== nextPrivateInfo.ufvk) return true;
    if (!prevPrivateInfo.balance?.eq?.(nextPrivateInfo.balance)) return true;
    if (prevPrivateInfo.birthday !== nextPrivateInfo.birthday) return true;
    if (prevPrivateInfo.lastSyncTimestamp !== nextPrivateInfo.lastSyncTimestamp) return true;
    if (prevPrivateInfo.lastSyncBlock !== nextPrivateInfo.lastSyncBlock) return true;
    if (prevPrivateInfo.syncState !== nextPrivateInfo.syncState) return true;
    if (prevPrivateInfo.lastProcessedBlock !== nextPrivateInfo.lastProcessedBlock) return true;
    if (prevPrivateInfo.currentSync?.state !== nextPrivateInfo.currentSync?.state) return true;
    if (
      prevPrivateInfo.currentSync?.lastBlockDownloaded !==
      nextPrivateInfo.currentSync?.lastBlockDownloaded
    )
      return true;
    if (
      prevPrivateInfo.currentSync?.lastProcessedBlock !==
      nextPrivateInfo.currentSync?.lastProcessedBlock
    )
      return true;
    if ((prevPrivateInfo.transactions?.length ?? 0) !== (nextPrivateInfo.transactions?.length ?? 0))
      return true;
  }

  if (cantonPersistedResources(prev) !== cantonPersistedResources(next)) return true;
  if (cardanoPersistedResources(prev) !== cardanoPersistedResources(next)) return true;

  // sub accounts
  if ((prev.subAccounts?.length ?? 0) !== (next.subAccounts?.length ?? 0)) return true;
  const prevSubs = prev.subAccounts ?? [];
  const nextSubs = next.subAccounts ?? [];
  for (let i = 0; i < prevSubs.length; i++) {
    const p = prevSubs[i];
    const n = nextSubs[i];
    if (!n || n.type !== "TokenAccount") return true;
    if (tokenAccountPersistedStateChanged(p, n)) return true;
  }

  return false;
}

/**
 * Returns true if the list of accounts has a change that is worth re-saving
 * (new/removed account or any account with persisted state changed).
 * Compares by index, like subAccounts.
 */
export function accountsPersistedStateChanged(
  oldAccounts: Account[],
  newAccounts: Account[],
): boolean {
  if (oldAccounts.length !== newAccounts.length) return true;
  for (let i = 0; i < newAccounts.length; i++) {
    if (accountPersistedStateChanged(oldAccounts[i], newAccounts[i])) return true;
  }
  return false;
}

function tokenAccountPersistedStateChanged(prev: TokenAccount, next: TokenAccount): boolean {
  return (
    prev.id !== next.id ||
    !prev.balance.eq(next.balance) ||
    prev.operationsCount !== next.operationsCount ||
    // A pending operation reserves balance until its operation is seen, so it must survive a restart.
    pendingOperationsChanged(prev.pendingOperations, next.pendingOperations) ||
    // As for main accounts: swaps recorded on a token account (e.g. a perps withdraw) are saved.
    swapHistoryChanged(prev.swapHistory, next.swapHistory)
  );
}

/** By what a pending operation reserves: one can replace another, or be resent with another burn,
 * without changing the count. */
function pendingOperationsChanged(prev: readonly Operation[], next: readonly Operation[]): boolean {
  if (prev === next) return false;
  return prev.length !== next.length || prev.some((op, i) => reservationChanged(op, next[i]));
}

function reservationChanged(prev: Operation, next: Operation): boolean {
  return (
    prev.id !== next.id ||
    !prev.fee.eq(next.fee) ||
    !prev.value.eq(next.value) ||
    sponsoredBurnOf(prev) !== sponsoredBurnOf(next)
  );
}

function sponsoredBurnOf(op: Operation): unknown {
  const raw = op.transactionRaw;
  return raw && "sponsoredBurn" in raw ? raw.sponsoredBurn : undefined;
}
