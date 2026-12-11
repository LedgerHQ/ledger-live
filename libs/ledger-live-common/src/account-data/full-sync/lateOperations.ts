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

export type LateOperationsEvent = LateOperationsReport & {
  currencyName: string;
  derivationMode: string;
};

export type FindLateOperationsOptions = {
  /** When this session last saw a sync of the account succeed, `0` when it has no valid one; `lastSyncDate` is used when undefined. */
  previousSuccessfulSyncAt?: number;
  now?: number;
  marginMs?: number;
};

type OperationLike = { id: string; hash: string; type: string; date: Date | string };

type OperationsHolder = {
  operations: readonly OperationLike[];
  pendingOperations: readonly OperationLike[];
};

/** The parts of an account, legacy or not, the detector reads. */
export type SyncedAccountSnapshot = OperationsHolder & {
  lastSyncDate: Date | string;
  subAccounts?: readonly (OperationsHolder & { id: string })[];
};

const timeOf = (date: Date | string) => new Date(date).getTime();
const isSyncTime = (time: number) => Number.isFinite(time) && time > 0;

function findNewOperations(before: OperationsHolder, after: OperationsHolder): OperationLike[] {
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
): { late: OperationLike[]; olderThanHistory: number } {
  const historyStart = oldestOperationTime(before);
  const late = findNewOperations(before, after).filter(op => timeOf(op.date) < lateBefore);
  const olderThanHistory = late.filter(op => timeOf(op.date) < historyStart).length;
  return { late, olderThanHistory };
}

function previousSync(
  storedSyncTime: number,
  previousSuccessfulSyncAt: number | undefined,
): { time: number; baseline: LateOperationsBaseline } {
  if (previousSuccessfulSyncAt !== undefined) {
    return { time: previousSuccessfulSyncAt, baseline: "session" };
  }
  return { time: storedSyncTime, baseline: "stored" };
}

/**
 * Operations a sync added although their date is older than the previous successful sync
 * (minus `marginMs` for indexing lag): that previous sync succeeded without them.
 */
export function findLateOperations(
  before: SyncedAccountSnapshot,
  after: SyncedAccountSnapshot,
  {
    previousSuccessfulSyncAt,
    now = Date.now(),
    marginMs = LATE_OPERATION_MARGIN_MS,
  }: FindLateOperationsOptions = {},
): LateOperationsReport | null {
  const storedSyncTime = timeOf(before.lastSyncDate);
  const neverSyncedOrCacheCleared = !isSyncTime(storedSyncTime);
  if (neverSyncedOrCacheCleared) return null;
  const { time: previousSyncTime, baseline } = previousSync(
    storedSyncTime,
    previousSuccessfulSyncAt,
  );
  if (!isSyncTime(previousSyncTime)) return null;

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
    minMissedBySeconds: Math.round(missedBySeconds.reduce((min, s) => Math.min(min, s), Infinity)),
    maxMissedBySeconds: Math.round(missedBySeconds.reduce((max, s) => Math.max(max, s), -Infinity)),
    secondsSincePreviousSync: Math.round((now - previousSyncTime) / 1000),
    baseline,
    operationTypes: [...new Set(all.map(({ type }) => type))],
  };
}

/** Tracks each `LateOperationsEvent` as `SyncLateOperations`, tagged with what triggered the sync. */
export const trackLateOperations =
  (trackAnalytics: (event: string, properties: Record<string, unknown>) => void, reason: string) =>
  (event: LateOperationsEvent): void =>
    trackAnalytics("SyncLateOperations", { ...event, reason });
