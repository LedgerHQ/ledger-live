import type { Account, Operation, TokenAccount } from "@ledgerhq/types-live";
import { CryptoCurrencyIdSchema, getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import type { TokenCurrency } from "@domain/entity-currency-token";
import { TokenCurrencyIdSchema } from "@domain/entity-currency-token";
import { genTokenAccount } from "@ledgerhq/ledger-wallet-framework/mocks/account";
import { genAccount } from "../../mock/account";
import { findLateOperations, LATE_OPERATION_MARGIN_MS } from "./lateOperations";

const HOUR = 60 * 60 * 1000;
const previousSync = new Date("2026-12-01T12:00:00Z").getTime();
const now = previousSync + 2 * HOUR;

const ethereum = getCryptoCurrencyById("ethereum");
const template = genAccount("late-ops", { currency: ethereum, operationsSize: 1 }).operations[0];

const op = (name: string, time: number, type: Operation["type"] = "IN"): Operation => ({
  ...template,
  id: `op-${name}`,
  hash: `hash-${name}`,
  type,
  date: new Date(time),
});

const history = [op("recent", previousSync - 5 * HOUR), op("oldest", previousSync - 50 * HOUR)];

const makeAccount = (
  operations: Operation[],
  overrides: Partial<Account> = {},
  subAccounts: TokenAccount[] = [],
): Account => ({
  ...genAccount("late-ops", { currency: ethereum, operationsSize: 0, subAccountsCount: 0 }),
  lastSyncDate: new Date(previousSync),
  operations,
  pendingOperations: [],
  subAccounts,
  ...overrides,
});

const token: TokenCurrency = {
  type: "TokenCurrency",
  id: TokenCurrencyIdSchema.parse("ethereum/erc20/mock"),
  name: "Mock Token",
  ticker: "MTK",
  contractAddress: "0x0000000000000000000000000000000000000001",
  parentCurrencyId: CryptoCurrencyIdSchema.parse("ethereum"),
  tokenType: "erc20",
  units: [{ name: "MTK", code: "MTK", magnitude: 18 }],
};

const tokenAccount = (id: string, operations: Operation[]): TokenAccount => ({
  ...genTokenAccount(0, makeAccount([]), token),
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
    const reread = { ...feesOnly, id: "op-sent-OUT", type: "OUT" as const };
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
