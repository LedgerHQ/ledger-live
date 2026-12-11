import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { genAccount } from "@ledgerhq/ledger-wallet-framework/mocks/account";
import type { Account, Operation, OperationType } from "@ledgerhq/types-live";
import { findLatestOperation } from "../findLatestOperation";

const HASH = "0x5c504ed432cb51138bcf09aa5e8a410dd4a1e204ef84bfed1be16dfba1b22060";

const account = genAccount("operation-details-latest", {
  currency: getCryptoCurrencyById("ethereum"),
  operationsSize: 2,
});

function withHash(type: OperationType, blockHeight: number | null, accountId = account.id) {
  return {
    ...account.operations[0],
    id: `${accountId}-${HASH}-${type}`,
    accountId,
    hash: HASH,
    type,
    blockHeight,
  } satisfies Operation;
}

function withOperations(fields: Partial<Account>): Account {
  return { ...account, ...fields };
}

describe("findLatestOperation", () => {
  it("should return the account's current version of the operation with the same id", () => {
    const pending = withHash("OUT", null);
    const confirmed = { ...pending, blockHeight: 100 };

    expect(findLatestOperation(withOperations({ operations: [confirmed] }), pending)).toBe(
      confirmed,
    );
  });

  it("should return the confirmed operation with the hash when the sync changed the pending id", () => {
    const confirmedFees = withHash("FEES", 100);

    expect(
      findLatestOperation(withOperations({ operations: [confirmedFees] }), withHash("OUT", null)),
    ).toBe(confirmedFees);
  });

  it("should keep a confirmed operation that the account does not list, such as a sub-operation", () => {
    const subOperation = withHash("OUT", 100, `${account.id}+ethereum%2Ferc20%2Fusd__coin`);
    const parentFees = withHash("FEES", 100);

    expect(findLatestOperation(withOperations({ operations: [parentFees] }), subOperation)).toBe(
      subOperation,
    );
  });

  it("should keep a pending operation of another account", () => {
    const tokenPending = withHash("OUT", null, `${account.id}+ethereum%2Ferc20%2Fusd__coin`);

    expect(
      findLatestOperation(withOperations({ operations: [withHash("FEES", 100)] }), tokenPending),
    ).toBe(tokenPending);
  });

  it("should keep the operation when nothing in the account has its id or hash", () => {
    const pending = withHash("OUT", null);

    expect(findLatestOperation(account, pending)).toBe(pending);
  });
});
