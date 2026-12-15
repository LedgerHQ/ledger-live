import { genAccount } from "@ledgerhq/ledger-wallet-framework/mocks/account";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import type { Operation } from "@ledgerhq/types-live";
import { operationsRevision } from "../operationsRevision";

const account = genAccount("operations-revision", {
  currency: getCryptoCurrencyById("ethereum"),
  operationsSize: 3,
  subAccountsCount: 0,
});

function operation(id: string, extra: Partial<Operation> = {}): Operation {
  return { ...account.operations[0], id, ...extra };
}

describe("operationsRevision", () => {
  it("should change when a pending operation other than the first is replaced", () => {
    const before = { ...account, pendingOperations: [operation("a"), operation("b")] };
    const after = { ...account, pendingOperations: [operation("a"), operation("c")] };

    expect(operationsRevision(after)).not.toBe(operationsRevision(before));
  });

  it("should change when an existing operation gains internal operations", () => {
    const [first, ...rest] = account.operations;
    const grown = {
      ...account,
      operations: [{ ...first, internalOperations: [operation("i")] }, ...rest],
    };

    expect(operationsRevision(grown)).not.toBe(operationsRevision(account));
  });

  it("should stay the same when nothing changed", () => {
    expect(operationsRevision({ ...account })).toBe(operationsRevision(account));
  });
});
