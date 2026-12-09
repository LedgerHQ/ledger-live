import {
  findLateOperations,
  LATE_OPERATION_MARGIN_MS,
  trackLateOperations,
  type LateOperationsEvent,
  type SyncedAccountSnapshot,
} from "./lateOperations";

const HOUR = 60 * 60 * 1000;
const previousSync = new Date("2026-12-01T12:00:00Z").getTime();
const now = previousSync + 2 * HOUR;

type Operation = SyncedAccountSnapshot["operations"][number];

const op = (name: string, time: number, type = "IN"): Operation => ({
  id: `op-${name}`,
  hash: `hash-${name}`,
  type,
  date: new Date(time),
});

const history = [op("recent", previousSync - 5 * HOUR), op("oldest", previousSync - 50 * HOUR)];

type TokenAccount = NonNullable<SyncedAccountSnapshot["subAccounts"]>[number];

const makeAccount = (
  operations: Operation[],
  overrides: Partial<SyncedAccountSnapshot> = {},
  subAccounts: TokenAccount[] = [],
): SyncedAccountSnapshot => ({
  lastSyncDate: new Date(previousSync),
  operations,
  pendingOperations: [],
  subAccounts,
  ...overrides,
});

const tokenAccount = (id: string, operations: Operation[]): TokenAccount => ({
  id,
  operations,
  pendingOperations: [],
});

describe("findLateOperations", () => {
  it("should return null when the sync added no operation", () => {
    const account = makeAccount(history);
    expect(findLateOperations(account, account, { now })).toBeNull();
  });

  it("should report an operation dated before the previous successful sync", () => {
    const missed = op("missed", previousSync - 3 * HOUR);
    const before = makeAccount(history);
    const after = makeAccount([history[0], missed, history[1]]);

    expect(findLateOperations(before, after, { now })).toEqual({
      lateOperationsCount: 1,
      lateTokenOperationsCount: 0,
      olderThanHistoryCount: 0,
      minMissedBySeconds: 3 * 3600,
      maxMissedBySeconds: 3 * 3600,
      secondsSincePreviousSync: 2 * 3600,
      baseline: "stored",
      operationTypes: ["IN"],
    });
  });

  it("should ignore an operation dated after the previous sync", () => {
    const fresh = op("fresh", previousSync + HOUR);
    expect(
      findLateOperations(makeAccount(history), makeAccount([fresh, ...history]), { now }),
    ).toBeNull();
  });

  it("should ignore an operation dated within the indexing margin", () => {
    const justBefore = op("just-before", previousSync - LATE_OPERATION_MARGIN_MS / 2);
    expect(
      findLateOperations(makeAccount(history), makeAccount([justBefore, ...history]), { now }),
    ).toBeNull();
  });

  it("should ignore an operation the user broadcast before the sync", () => {
    const sent = op("sent", previousSync - 3 * HOUR, "OUT");
    const before = makeAccount(history, { pendingOperations: [{ ...sent, id: "pending-id" }] });
    const after = makeAccount([history[0], sent, history[1]]);
    expect(findLateOperations(before, after, { now })).toBeNull();
  });

  it("should ignore a known transaction re-read with another operation type", () => {
    const feesOnly = op("sent", previousSync - 3 * HOUR, "FEES");
    const reread = { ...feesOnly, id: "op-sent-OUT", type: "OUT" };
    const before = makeAccount([history[0], feesOnly, history[1]]);
    const after = makeAccount([history[0], reread, history[1]]);
    expect(findLateOperations(before, after, { now })).toBeNull();
  });

  it("should report operations older than the whole stored history apart", () => {
    const backfill = op("backfill", previousSync - 100 * HOUR);
    expect(
      findLateOperations(makeAccount(history), makeAccount([...history, backfill]), { now }),
    ).toMatchObject({ lateOperationsCount: 1, olderThanHistoryCount: 1 });
  });

  it("should measure from the last sync this session saw succeed when known", () => {
    const lastSuccess = previousSync - 6 * HOUR;
    const missed = op("missed", previousSync - 3 * HOUR);
    const before = makeAccount(history);
    const after = makeAccount([history[0], missed, history[1]]);

    expect(
      findLateOperations(before, after, { now, previousSuccessfulSyncAt: lastSuccess }),
    ).toBeNull();
    expect(
      findLateOperations(before, after, { now, previousSuccessfulSyncAt: previousSync - 2 * HOUR }),
    ).toMatchObject({ baseline: "session", minMissedBySeconds: 3600 });
  });

  it("should return null when the account was never synced", () => {
    const missed = op("missed", previousSync - 3 * HOUR);
    const before = makeAccount(history, { lastSyncDate: new Date(0) });
    expect(findLateOperations(before, makeAccount([missed, ...history]), { now })).toBeNull();
  });

  it("should return null when this session has no valid previous successful sync", () => {
    const missed = op("missed", previousSync - 3 * HOUR);
    const after = makeAccount([missed, ...history]);
    expect(
      findLateOperations(makeAccount(history), after, { now, previousSuccessfulSyncAt: 0 }),
    ).toBeNull();
  });

  it("should return null on the sync rebuilding an account whose cache was cleared this session", () => {
    const cleared = makeAccount([], { lastSyncDate: new Date(0) });
    expect(
      findLateOperations(cleared, makeAccount(history), {
        now,
        previousSuccessfulSyncAt: previousSync,
      }),
    ).toBeNull();
  });

  it("should report a batch of late operations larger than the call argument limit", () => {
    const batch = Array.from({ length: 200_000 }, (_, i) =>
      op(`batch-${i}`, previousSync - HOUR - i * 1000),
    );
    expect(findLateOperations(makeAccount([]), makeAccount(batch), { now })).toMatchObject({
      lateOperationsCount: 200_000,
      minMissedBySeconds: 3600,
      maxMissedBySeconds: 3600 + 199_999,
    });
  });

  it("should count late operations of a token account that existed before the sync", () => {
    const missed = op("token-missed", previousSync - 3 * HOUR, "OUT");
    const before = makeAccount(history, {}, [tokenAccount("usdc", history)]);
    const after = makeAccount(history, {}, [
      tokenAccount("usdc", [history[0], missed, history[1]]),
    ]);

    expect(findLateOperations(before, after, { now })).toMatchObject({
      lateOperationsCount: 0,
      lateTokenOperationsCount: 1,
      operationTypes: ["OUT"],
    });
  });

  it("should ignore operations of a token account that appeared during the sync", () => {
    const old = op("token-old", previousSync - 3 * HOUR);
    const after = makeAccount(history, {}, [tokenAccount("new-token", [old])]);
    expect(findLateOperations(makeAccount(history), after, { now })).toBeNull();
  });
});

describe("trackLateOperations", () => {
  it("should track the event as SyncLateOperations with what triggered the sync", () => {
    const trackAnalytics = jest.fn();
    const event: LateOperationsEvent = {
      currencyName: "Ethereum",
      derivationMode: "",
      lateOperationsCount: 1,
      lateTokenOperationsCount: 0,
      olderThanHistoryCount: 0,
      minMissedBySeconds: 60,
      maxMissedBySeconds: 60,
      secondsSincePreviousSync: 120,
      baseline: "stored",
      operationTypes: ["IN"],
    };

    trackLateOperations(trackAnalytics, "background")(event);

    expect(trackAnalytics).toHaveBeenCalledWith("SyncLateOperations", {
      ...event,
      reason: "background",
    });
  });
});
