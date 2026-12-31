import BigNumber from "bignumber.js";
import type { Account, Operation, TokenAccount } from "@ledgerhq/types-live";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { genAccount } from "@ledgerhq/ledger-wallet-framework/mocks/account";
import { encodeOperationId } from "@ledgerhq/ledger-wallet-framework/operation";
import { addPendingOperation } from "../../../account/index";
import { getNativeSpendableAfterPending } from "../../../bridge/generic-coin-framework/utils";
import { buildRentReservationOperation, removePendingOperation } from "./rentReservation";

const MAIN_ID = "js:2:tron:TPARENT:";
const TOKEN_ID = "js:2:tron:TPARENT:+tron%2Ftrc20%2Ftr7nhqjekqxgtci8q8zy4pl8otszgjlj6t";
const PAYER = "TPAYER0000000000000000000000000000";

const reserve = (overrides: Partial<Parameters<typeof buildRentReservationOperation>[0]> = {}) =>
  buildRentReservationOperation({
    accountId: TOKEN_ID,
    payerAddress: PAYER,
    paymentTxId: "txA-hash-1",
    rentAmount: 3_200_000n,
    networkFee: 0n,
    reservationSequence: "123.5",
    ...overrides,
  });

const mainAccount = (): Account => ({
  ...genAccount("tron", { currency: getCryptoCurrencyById("tron") }),
  id: MAIN_ID,
  pendingOperations: [],
  subAccounts: [
    { type: "TokenAccount", id: TOKEN_ID, pendingOperations: [] } as unknown as TokenAccount,
  ],
});

describe("buildRentReservationOperation", () => {
  it("locks the rent as the value of a fee-less pending OUT op on the fee-token sub-account", () => {
    const op = reserve();
    if (!op) throw new Error("expected an operation");

    expect(op.type).toBe("OUT");
    expect(op.id).toBe(encodeOperationId(TOKEN_ID, "txA-hash-1", "OUT"));
    expect(op.accountId).toBe(TOKEN_ID);
    expect(op.hash).toBe("txA-hash-1");
    expect(op.senders).toEqual([PAYER]);
    expect(op.value.toString()).toBe("3200000");
    expect(op.fee.toString()).toBe("0");
    expect(op.transactionRaw).toBeUndefined();
  });

  it("locks a rent paid in TRX, and the fee its payment burns, on the main account", () => {
    const op = reserve({ accountId: MAIN_ID, rentAmount: 2_000_000n, networkFee: 268_000n });
    if (!op) throw new Error("expected an operation");

    expect(op).toMatchObject({ type: "OUT", accountId: MAIN_ID });
    expect(op.value.toString()).toBe("2000000");
    expect(op.fee.toString()).toBe("268000");
    const account = { ...mainAccount(), spendableBalance: new BigNumber(10_000_000) };
    expect(getNativeSpendableAfterPending(addPendingOperation(account, op)).toString()).toBe(
      "7732000",
    );
  });

  it("uses the seam-provided dedup key as the sequence", () => {
    expect(reserve()?.transactionSequenceNumber?.toString()).toBe("123.5");
  });

  it.each([
    ["paymentTxId is missing", { paymentTxId: "" }],
    ["payerAddress is missing", { payerAddress: "" }],
    ["the rent is negative", { rentAmount: -1n }],
    ["the rent is zero", { rentAmount: 0n }],
    ["the dedup key is not a number", { reservationSequence: "not-a-number" }],
  ])("returns null when %s", (_, overrides) => {
    expect(reserve(overrides)).toBeNull();
  });
});

describe("removePendingOperation", () => {
  const reserved = (accountId: string): [Account, Operation] => {
    const op = reserve({ accountId });
    if (!op) throw new Error("expected an operation");
    return [addPendingOperation(mainAccount(), op), op];
  };
  const pendingOf = (account: Account) => [
    ...account.pendingOperations,
    ...(account.subAccounts ?? []).flatMap(subAccount => subAccount.pendingOperations),
  ];

  it.each([
    ["the main account", MAIN_ID],
    ["a token account", TOKEN_ID],
  ])("drops a rent reserved on %s", (_, accountId) => {
    const [account, op] = reserved(accountId);
    expect(pendingOf(account)).toEqual([op]);

    expect(pendingOf(removePendingOperation(account, op.hash))).toEqual([]);
  });

  it("returns the same account when no operation is of that transaction", () => {
    const [account] = reserved(TOKEN_ID);

    expect(removePendingOperation(account, "unknown")).toBe(account);
  });
});
