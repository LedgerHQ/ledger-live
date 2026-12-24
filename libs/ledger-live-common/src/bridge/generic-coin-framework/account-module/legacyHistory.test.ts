import BigNumber from "bignumber.js";
import {
  createMemoryHistoryStore,
  type AccountOperation,
} from "@ledgerhq/account-module-framework";
import type { Account, Operation } from "@ledgerhq/types-live";
import {
  isHistoryOfModule,
  moduleHistoryOf,
  moduleOperationIdOf,
  moduleOperationRef,
  withHistoryChanges,
  withSourceType,
} from "./legacyHistory";

const ADDRESS = "0xAbC0000000000000000000000000000000000001";
const OTHER = "0xdef0000000000000000000000000000000000002";

function moduleOp(overrides: Partial<AccountOperation> = {}): AccountOperation {
  return {
    id: `${ADDRESS}-0xh1-OUT`,
    hash: "0xh1",
    type: "OUT",
    value: 10n,
    fee: 1n,
    asset: { type: "native" },
    senders: [ADDRESS],
    recipients: [OTHER],
    feesPayer: ADDRESS,
    block: { height: 7, hash: "0xb7", time: new Date(7000) },
    date: new Date(7000),
    failed: false,
    details: { sequence: 3n },
    ...overrides,
  };
}

function row(op: AccountOperation, overrides: Partial<Operation> = {}): Operation {
  return {
    id: `js:2:ethereum:${ADDRESS}:-${op.hash}-${op.type}`,
    hash: op.hash,
    type: op.type as Operation["type"],
    value: new BigNumber(0),
    fee: new BigNumber(0),
    senders: op.senders,
    recipients: op.recipients,
    blockHeight: op.block?.height ?? null,
    blockHash: op.block?.hash ?? null,
    accountId: "accountId",
    date: op.date,
    extra: { accountModule: moduleOperationRef(op, ADDRESS, op.type) },
    ...overrides,
  } as Operation;
}

function account(overrides: Partial<Account>): Account {
  return { operations: [], pendingOperations: [], subAccounts: [], ...overrides } as Account;
}

describe("moduleOperationRef", () => {
  it("writes the hash and the account address of the id as one sign each", () => {
    expect(moduleOperationRef(moduleOp(), ADDRESS, "OUT")).toEqual({ c: "@-#-OUT", p: 1, s: "3" });
  });

  it("keeps an id that holds either sign as is", () => {
    const op = moduleOp({ id: "0xh1#2" });
    expect(moduleOperationRef(op, ADDRESS, "OUT").i).toBe("0xh1#2");
    expect(moduleOperationIdOf(row(op), ADDRESS)).toBe("0xh1#2");
  });

  it("keeps no sequence the account does not own", () => {
    const op = moduleOp({ type: "IN", feesPayer: OTHER });
    expect(moduleOperationRef(op, ADDRESS, "IN")).toEqual({ c: "@-#-OUT" });
  });

  it("follows the owner the coin module names over the payer", () => {
    const owned = moduleOp({
      feesPayer: OTHER,
      details: { sequence: "9", sequenceOwner: ADDRESS },
    });
    expect(moduleOperationRef(owned, ADDRESS, "OUT")).toMatchObject({ s: "9", o: "@" });
    const notOwned = moduleOp({ details: { sequence: "9", sequenceOwner: OTHER } });
    expect(moduleOperationRef(notOwned, ADDRESS, "OUT")).not.toHaveProperty("s");
  });

  it("keeps the module type only when the row's differs", () => {
    expect(moduleOperationRef(moduleOp(), ADDRESS, "FEES").t).toBe("OUT");
  });
});

describe("withSourceType", () => {
  it("names the type of the operation a built row stands for", () => {
    const extra = { accountModule: { c: "#-1" } };
    expect(withSourceType(extra, "IN", "NONE")).toEqual({ accountModule: { c: "#-1", t: "IN" } });
    expect(withSourceType(extra, "IN", "IN")).toBe(extra);
    expect(withSourceType({}, "IN", "NONE")).toEqual({});
  });
});

describe("moduleHistoryOf", () => {
  const pendingOp = (overrides: Partial<AccountOperation> = {}) =>
    moduleOp({ id: "0xh1-OUT", block: null, optimistic: true, feesPayer: undefined, ...overrides });

  it("reads the sequence of a pending send from its row", () => {
    const sent = row(pendingOp(), { transactionSequenceNumber: new BigNumber(12) });
    const [read] = moduleHistoryOf(account({ pendingOperations: [sent] }), ADDRESS);
    expect(read).toMatchObject({ id: "0xh1-OUT", optimistic: true, details: { sequence: "12" } });
  });

  it("reads no sequence from a pending operation that was not sent from here", () => {
    const received = row(pendingOp({ optimistic: undefined, feesPayer: OTHER }), {
      transactionSequenceNumber: new BigNumber(12),
    });
    const [read] = moduleHistoryOf(account({ pendingOperations: [received] }), ADDRESS);
    expect(read).not.toHaveProperty("details");
    expect(read).not.toHaveProperty("optimistic");
  });

  it("reads a pending row that has no reference", () => {
    const sent = row(pendingOp(), {
      transactionSequenceNumber: new BigNumber(12),
      extra: {},
    });
    expect(moduleHistoryOf(account({ pendingOperations: [sent] }), ADDRESS)).toEqual([
      expect.objectContaining({ id: "0xh1-OUT", optimistic: true, details: { sequence: "12" } }),
    ]);
  });

  it("reads back what a pending UTXO send reserves", () => {
    const details = {
      inputs: ["tx-0"],
      replaceable: true,
      changeAddress: "change",
      changeIndex: 4,
    };
    const op = pendingOp({ details });
    const sent = row(op, {
      extra: { inputs: details.inputs, accountModule: moduleOperationRef(op, ADDRESS, "OUT") },
    });
    const [read] = moduleHistoryOf(account({ pendingOperations: [sent] }), ADDRESS);
    expect(read.details).toEqual(details);
  });

  it("reads back what the module reads from its history", () => {
    const op = moduleOp();

    const [read] = moduleHistoryOf(account({ operations: [row(op)] }), ADDRESS);

    expect(read).toMatchObject({
      id: op.id,
      hash: op.hash,
      type: "OUT",
      senders: op.senders,
      feesPayer: ADDRESS,
      block: { height: 7, hash: "0xb7", time: new Date(7000) },
      date: new Date(7000),
      failed: false,
      details: { sequence: "3" },
    });
    expect(read.optimistic).toBeUndefined();
  });

  it("reads token, internal and pending rows, each operation once", () => {
    const token = moduleOp({ id: "0xh2-erc20-0-IN", hash: "0xh2", type: "IN", feesPayer: OTHER });
    const internal = moduleOp({ id: "0xh3-internal-0-IN", hash: "0xh3", type: "IN" });
    const pending = moduleOp({ id: "0xh4-OUT", hash: "0xh4", block: null, optimistic: true });
    const parent = row(token, {
      type: "NONE",
      extra: withSourceType(row(token).extra, "IN", "NONE"),
    });
    const stored = account({
      operations: [parent, row(moduleOp(), { internalOperations: [row(internal)] })],
      subAccounts: [{ operations: [row(token)], pendingOperations: [] } as never],
      pendingOperations: [row(pending, { blockHeight: null, blockHash: null })],
    });

    const history = moduleHistoryOf(stored, ADDRESS);

    expect(history.map(op => [op.id, op.type, op.optimistic === true])).toEqual([
      ["0xh2-erc20-0-IN", "IN", false],
      ["0xh3-internal-0-IN", "IN", false],
      [`${ADDRESS}-0xh1-OUT`, "OUT", false],
      ["0xh4-OUT", "OUT", true],
    ]);
    expect(history[3].block).toBeNull();
  });

  it("reads back the outpoints a UTXO operation spends", () => {
    const op = moduleOp();
    const extra = { ...(row(op).extra as object), inputs: ["0xh0-1"] };
    const [read] = moduleHistoryOf(account({ operations: [row(op, { extra })] }), ADDRESS);
    expect(read.details).toMatchObject({ inputs: ["0xh0-1"] });
  });

  it("leaves out a row the module did not write", () => {
    const stored = account({ operations: [row(moduleOp(), { extra: {} })] });
    expect(moduleHistoryOf(stored, ADDRESS)).toEqual([]);
  });
});

describe("withHistoryChanges", () => {
  it("records the last write of each operation and the removals not written again", async () => {
    const { store, changes } = withHistoryChanges(createMemoryHistoryStore([moduleOp()]));
    const a = moduleOp({ id: "a" });
    const b = moduleOp({ id: "b" });

    await store.upsert([a, b]);
    await store.remove(["b", "kept-out"]);
    await store.upsert([{ ...a, type: "IN" }]);

    expect(changes()).toEqual({ upserted: [{ ...a, type: "IN" }], removed: ["b", "kept-out"] });
    expect((await store.list()).items.map(op => op.id).sort()).toEqual(["a", moduleOp().id].sort());
  });
});

describe("isHistoryOfModule", () => {
  const fromModule = { hash: "new", extra: { accountModule: { c: "#-OUT" } } };
  const fromElsewhere = { hash: "new", extra: {} };
  const older = { hash: "old", extra: {} };

  it.each([
    ["the newest transaction comes from the module", [fromModule, older], 2, true],
    ["one of its rows does", [fromElsewhere, fromModule], 2, true],
    ["another path wrote it", [{ hash: "newer", extra: {} }, fromModule], 2, false],
    ["the account never had an operation", [], 0, true],
    ["its operations were dropped", [], 2, false],
  ])("when %s", (_, operations, operationsCount, expected) => {
    expect(isHistoryOfModule({ operations, operationsCount } as never)).toBe(expected);
  });
});
