import { OperationDetailsAccountNotFound, OperationDetailsOperationNotFound } from "./errors";
import {
  findOperationByHash,
  findOperationDetailsTarget,
  type OperationDetailsAccount,
} from "./findOperationDetailsTarget";

type Operation = { id: string; hash: string; type: string };
type Account = OperationDetailsAccount<Operation>;

const HASH = "0x5c504ed432cb51138bcf09aa5e8a410dd4a1e204ef84bfed1be16dfba1b22060";
const OTHER_HASH = "0x9f2a7c1d3b4e5f60718293a4b5c6d7e8f90a1b2c3d4e5f60718293a4b5c6d7e8";
const MAIN_ID = "js:2:ethereum:0xabc:";
const TOKEN_ID = `${MAIN_ID}+ethereum%2Ferc20%2Fusd__coin`;

function operation(accountId: string, type: string, hash = HASH): Operation {
  return { id: `${accountId}-${hash}-${type}`, hash, type };
}

function account(id: string, fields: Partial<Account> = {}): Account {
  return { id, operations: [operation(id, "IN", OTHER_HASH)], pendingOperations: [], ...fields };
}

const walletAccountIds = new Map([
  ["wallet-main", MAIN_ID],
  ["wallet-token", TOKEN_ID],
]);
const getAccountIdFromWalletAccountId = (walletAccountId: string) =>
  walletAccountIds.get(walletAccountId);

function find(accounts: Account[], walletAccountId: string, transactionHash = HASH) {
  return findOperationDetailsTarget(
    { walletAccountId, transactionHash },
    { accounts, getAccountIdFromWalletAccountId },
  );
}

describe("findOperationDetailsTarget", () => {
  it("should return the confirmed operation and no parent for a main account", () => {
    const deposit = operation(MAIN_ID, "OUT");
    const main = account(MAIN_ID, { operations: [deposit] });

    expect(find([main], "wallet-main")).toEqual({
      accountId: MAIN_ID,
      parentId: undefined,
      operation: deposit,
    });
  });

  it("should return the pending operation when only a pending operation has the hash", () => {
    const pendingDeposit = operation(MAIN_ID, "OUT");
    const main = account(MAIN_ID, { pendingOperations: [pendingDeposit] });

    expect(find([main], "wallet-main").operation).toBe(pendingDeposit);
  });

  it("should return the confirmed operation when the sync confirmed the pending one with another type", () => {
    const confirmedFees = operation(MAIN_ID, "FEES");
    const main = account(MAIN_ID, {
      operations: [confirmedFees],
      pendingOperations: [operation(MAIN_ID, "OUT")],
    });

    expect(find([main], "wallet-main").operation).toBe(confirmedFees);
  });

  it("should return a confirmed incoming operation before a pending outgoing one", () => {
    const confirmedIn = operation(MAIN_ID, "IN");
    const main = account(MAIN_ID, {
      operations: [confirmedIn],
      pendingOperations: [operation(MAIN_ID, "OUT")],
    });

    expect(find([main], "wallet-main").operation).toBe(confirmedIn);
  });

  it("should return the token operation and its parent id for a token account", () => {
    const tokenDeposit = operation(TOKEN_ID, "OUT");
    const token = account(TOKEN_ID, { parentId: MAIN_ID, operations: [tokenDeposit] });

    expect(find([account(MAIN_ID), token], "wallet-token")).toEqual({
      accountId: TOKEN_ID,
      parentId: MAIN_ID,
      operation: tokenDeposit,
    });
  });

  it("should return the operation of the requested account when main FEES and token OUT share the hash", () => {
    const mainFees = operation(MAIN_ID, "FEES");
    const tokenOut = operation(TOKEN_ID, "OUT");
    const accounts = [
      account(MAIN_ID, { operations: [mainFees] }),
      account(TOKEN_ID, { parentId: MAIN_ID, operations: [tokenOut] }),
    ];

    expect(find(accounts, "wallet-main").operation).toBe(mainFees);
    expect(find(accounts, "wallet-token").operation).toBe(tokenOut);
  });

  it("should throw OperationDetailsOperationNotFound when the hash differs only by letter case", () => {
    const main = account(MAIN_ID, { operations: [operation(MAIN_ID, "OUT")] });

    expect(() => find([main], "wallet-main", HASH.toUpperCase())).toThrow(
      OperationDetailsOperationNotFound,
    );
  });

  it("should throw OperationDetailsOperationNotFound when no operation has the hash", () => {
    expect(() => find([account(MAIN_ID)], "wallet-main")).toThrow(
      OperationDetailsOperationNotFound,
    );
  });

  it("should throw OperationDetailsAccountNotFound when the account is not in the list", () => {
    expect(() => find([account(TOKEN_ID)], "wallet-main")).toThrow(OperationDetailsAccountNotFound);
  });

  it("should throw OperationDetailsAccountNotFound when the account id was never exposed to a live app", () => {
    expect(() => find([account(MAIN_ID)], "wallet-unknown")).toThrow(
      OperationDetailsAccountNotFound,
    );
  });
});

describe("findOperationByHash", () => {
  it.each([
    { name: "a self-transfer", types: ["IN", "OUT"], expected: "OUT" },
    {
      name: "a delegation that claims rewards",
      types: ["REWARD", "DELEGATE"],
      expected: "DELEGATE",
    },
    { name: "a withdrawal with its fees", types: ["FEES", "IN"], expected: "IN" },
    { name: "a stake with its fees", types: ["FEES", "STAKE"], expected: "STAKE" },
    {
      name: "an unstake that pays rewards",
      types: ["REWARD_PAYOUT", "UNSTAKE"],
      expected: "UNSTAKE",
    },
  ])("should return $expected for $name, in any order", ({ types: [first, second], expected }) => {
    const inOrder = [operation(MAIN_ID, first), operation(MAIN_ID, second)];
    const reversed = [operation(MAIN_ID, second), operation(MAIN_ID, first)];

    for (const operations of [inOrder, reversed]) {
      expect(findOperationByHash({ operations, pendingOperations: [] }, HASH)?.type).toBe(expected);
    }
  });

  it("should apply the same order to pending operations", () => {
    const pendingOperations = [operation(MAIN_ID, "FEES"), operation(MAIN_ID, "OUT")];

    expect(findOperationByHash({ operations: [], pendingOperations }, HASH)?.type).toBe("OUT");
  });

  it("should return the first of two operations of the same kind", () => {
    const first = operation(MAIN_ID, "DELEGATE");
    const second = operation(MAIN_ID, "UNDELEGATE");

    expect(findOperationByHash({ operations: [first, second], pendingOperations: [] }, HASH)).toBe(
      first,
    );
  });
});
