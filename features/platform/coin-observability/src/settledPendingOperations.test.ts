import { settledPendingOperations, type SettlementAccount } from "./settledPendingOperations";

type Operation = { hash: string; type: string; hasFailed?: boolean; blockHeight: number | null };
type Account = SettlementAccount<Operation>;
type MainAccount = Account & { subAccounts: Account[] };

const operation = (hash: string, fields: Partial<Operation> = {}): Operation => ({
  hash,
  type: "OUT",
  blockHeight: null,
  ...fields,
});

const mined = (hash: string, fields: Partial<Operation> = {}): Operation =>
  operation(hash, { blockHeight: 100, ...fields });

const tokenAccount = (fields: Partial<Account> = {}): Account => ({
  id: "token",
  operations: [],
  pendingOperations: [],
  ...fields,
});

const mainAccount = (fields: Partial<MainAccount> = {}): MainAccount => ({
  id: "main",
  operations: [],
  pendingOperations: [],
  subAccounts: [],
  ...fields,
});

describe("settledPendingOperations", () => {
  it("reports a pending operation that confirmed", () => {
    const pending = operation("h");
    const settled = settledPendingOperations(
      mainAccount({ pendingOperations: [pending] }),
      mainAccount({ operations: [mined("h")] }),
    );

    expect(settled).toEqual([
      {
        account: expect.objectContaining({ id: "main" }),
        operation: pending,
        outcome: "settled_success",
      },
    ]);
  });

  it("reports a pending operation that failed on chain", () => {
    const settled = settledPendingOperations(
      mainAccount({ pendingOperations: [operation("h")] }),
      mainAccount({ operations: [mined("h", { hasFailed: true })] }),
    );

    expect(settled.map(({ outcome }) => outcome)).toEqual(["settled_failed"]);
  });

  it("reports a pending operation dropped without a confirmed operation as expired", () => {
    const settled = settledPendingOperations(
      mainAccount({ pendingOperations: [operation("h")] }),
      mainAccount(),
    );

    expect(settled.map(({ outcome }) => outcome)).toEqual(["expired_unconfirmed"]);
  });

  it.each([null, 0])(
    "reports an operation dropped while its history row is unmined (height %p) as expired",
    blockHeight => {
      const settled = settledPendingOperations(
        mainAccount({ pendingOperations: [operation("h")] }),
        mainAccount({ operations: [operation("h", { blockHeight })] }),
      );

      expect(settled.map(({ outcome }) => outcome)).toEqual(["expired_unconfirmed"]);
    },
  );

  it("reports nothing while the operation is still pending", () => {
    const account = mainAccount({ pendingOperations: [operation("h")] });

    expect(settledPendingOperations(account, account)).toEqual([]);
  });

  it("reports each settled hash of one update", () => {
    const settled = settledPendingOperations(
      mainAccount({ pendingOperations: [operation("a"), operation("b")] }),
      mainAccount({ operations: [mined("a")] }),
    );

    expect(settled.map(({ operation: { hash }, outcome }) => [hash, outcome])).toEqual([
      ["a", "settled_success"],
      ["b", "expired_unconfirmed"],
    ]);
  });

  it("reports a token transfer once, on its token account", () => {
    const transfer = operation("h", { type: "OUT" });
    const settled = settledPendingOperations(
      mainAccount({
        pendingOperations: [operation("h", { type: "FEES" })],
        subAccounts: [tokenAccount({ pendingOperations: [transfer] })],
      }),
      mainAccount({
        operations: [mined("h", { type: "FEES" })],
        subAccounts: [tokenAccount({ operations: [{ ...transfer, blockHeight: 100 }] })],
      }),
    );

    expect(settled).toEqual([
      {
        account: expect.objectContaining({ id: "token" }),
        operation: transfer,
        outcome: "settled_success",
      },
    ]);
  });

  it("reports a reverted token transfer as failed though its token account has no operation", () => {
    const settled = settledPendingOperations(
      mainAccount({
        pendingOperations: [operation("h", { type: "FEES" })],
        subAccounts: [tokenAccount({ pendingOperations: [operation("h")] })],
      }),
      mainAccount({
        operations: [mined("h", { type: "FEES", hasFailed: true })],
        subAccounts: [tokenAccount()],
      }),
    );

    expect(settled).toEqual([
      expect.objectContaining({
        account: expect.objectContaining({ id: "token" }),
        outcome: "settled_failed",
      }),
    ]);
  });

  it("reports a token transfer on the main account when its token account is gone", () => {
    const settled = settledPendingOperations(
      mainAccount({
        pendingOperations: [operation("h", { type: "FEES" })],
        subAccounts: [tokenAccount({ pendingOperations: [operation("h")] })],
      }),
      mainAccount({ operations: [mined("h", { type: "FEES" })] }),
    );

    expect(settled).toEqual([
      expect.objectContaining({
        account: expect.objectContaining({ id: "main" }),
        outcome: "settled_success",
      }),
    ]);
  });

  it("waits for a hash to leave every account, then reports it once", () => {
    const bothPending = mainAccount({
      pendingOperations: [operation("h", { type: "FEES" })],
      subAccounts: [tokenAccount({ pendingOperations: [operation("h")] })],
    });
    const mainStillPending = mainAccount({
      pendingOperations: [operation("h", { type: "FEES" })],
      subAccounts: [tokenAccount()],
    });
    const noneInPending = mainAccount({
      operations: [mined("h", { type: "FEES" })],
      subAccounts: [tokenAccount()],
    });

    expect(settledPendingOperations(bothPending, mainStillPending)).toEqual([]);
    expect(settledPendingOperations(mainStillPending, noneInPending)).toHaveLength(1);
  });
});
