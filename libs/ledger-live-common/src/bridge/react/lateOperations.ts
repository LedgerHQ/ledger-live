import type { Account, Operation, TokenAccount } from "@ledgerhq/types-live";

export const LATE_OPERATION_MARGIN_MS = 30 * 60 * 1000;

export type LateOperationsBaseline = "session" | "stored";

export type LateOperationsReport = {
  lateOperationsCount: number;
  lateTokenOperationsCount: number;
  olderThanHistoryCount: number;
  minMissedBySeconds: number;
  maxMissedBySeconds: number;
  secondsSincePreviousSync: number;
  baseline: LateOperationsBaseline;
  operationTypes: string[];
};

export type FindLateOperationsOptions = {
  /** When this session last saw a sync of the account succeed; `lastSyncDate` is used otherwise. */
  previousSuccessfulSyncAt?: number;
  now?: number;
  marginMs?: number;
};

type OperationsHolder = Pick<Account | TokenAccount, "operations" | "pendingOperations">;

const timeOf = (date: Date | string) => new Date(date).getTime();

function findNewOperations(before: OperationsHolder, after: OperationsHolder): Operation[] {
  const known = [...before.operations, ...before.pendingOperations];
  const knownIds = new Set(known.map(({ id }) => id));
  const knownHashes = new Set(known.map(({ hash }) => hash));
  return after.operations.filter(op => !knownIds.has(op.id) && !knownHashes.has(op.hash));
}

function oldestOperationTime({ operations }: OperationsHolder): number {
  const oldest = operations.at(-1);
  return oldest ? timeOf(oldest.date) : -Infinity;
}

function findLateIn(
  before: OperationsHolder,
  after: OperationsHolder,
  lateBefore: number,
): { late: Operation[]; olderThanHistory: number } {
  const historyStart = oldestOperationTime(before);
  const late = findNewOperations(before, after).filter(op => timeOf(op.date) < lateBefore);
  const olderThanHistory = late.filter(op => timeOf(op.date) < historyStart).length;
  return { late, olderThanHistory };
}

function previousSync(
  before: Account,
  previousSuccessfulSyncAt: number | undefined,
): { time: number; baseline: LateOperationsBaseline } {
  if (previousSuccessfulSyncAt !== undefined) {
    return { time: previousSuccessfulSyncAt, baseline: "session" };
  }
  return { time: timeOf(before.lastSyncDate), baseline: "stored" };
}

/**
 * Operations a sync added although their date is older than the previous successful sync
 * (minus `marginMs` for indexing lag): that previous sync succeeded without them.
 */
export function findLateOperations(
  before: Account,
  after: Account,
  {
    previousSuccessfulSyncAt,
    now = Date.now(),
    marginMs = LATE_OPERATION_MARGIN_MS,
  }: FindLateOperationsOptions = {},
): LateOperationsReport | null {
  const { time: previousSyncTime, baseline } = previousSync(before, previousSuccessfulSyncAt);
  const neverSyncedBefore = !Number.isFinite(previousSyncTime) || previousSyncTime <= 0;
  if (neverSyncedBefore) return null;

  const lateBefore = previousSyncTime - marginMs;
  const subAccountsBefore = new Map((before.subAccounts ?? []).map(sub => [sub.id, sub]));

  const main = findLateIn(before, after, lateBefore);
  const tokens = (after.subAccounts ?? []).flatMap(sub => {
    const subBefore = subAccountsBefore.get(sub.id);
    return subBefore ? [findLateIn(subBefore, sub, lateBefore)] : [];
  });
  const lateTokenOperations = tokens.flatMap(({ late }) => late);

  const all = [...main.late, ...lateTokenOperations];
  if (all.length === 0) return null;

  const missedBySeconds = all.map(op => (previousSyncTime - timeOf(op.date)) / 1000);
  return {
    lateOperationsCount: main.late.length,
    lateTokenOperationsCount: lateTokenOperations.length,
    olderThanHistoryCount:
      main.olderThanHistory +
      tokens.reduce((sum, { olderThanHistory }) => sum + olderThanHistory, 0),
    minMissedBySeconds: Math.round(Math.min(...missedBySeconds)),
    maxMissedBySeconds: Math.round(Math.max(...missedBySeconds)),
    secondsSincePreviousSync: Math.round((now - previousSyncTime) / 1000),
    baseline,
    operationTypes: [...new Set(all.map(({ type }) => type))],
  };
}
