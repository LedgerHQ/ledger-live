import BigNumber from "bignumber.js";
import { TonCommentInvalid } from "./errors";
import { makeGetTransactionStatus } from "./getTransactionStatus";
import { createMockTonContext } from "./test/context";
import { DEFAULT_MINIMUM_REQUIRED_BALANCE } from "./tuning";
import * as logicValidateMemo from "./logic/validateMemo";
import { TonAccount, Transaction } from "./types";

jest.mock("./logic/validateMemo");

const getTransactionStatus = makeGetTransactionStatus(createMockTonContext());

describe("getTransactionStatus", () => {
  const spiedValidateMemo = logicValidateMemo.validateMemo as jest.Mock;

  beforeEach(() => {
    spiedValidateMemo.mockClear();
  });

  it("should not set error on transaction when comment is validated", async () => {
    spiedValidateMemo.mockReturnValue(true);

    const account = {
      balance: new BigNumber(DEFAULT_MINIMUM_REQUIRED_BALANCE),
      currency: { id: "ton", name: "ton" },
    } as TonAccount;
    const transaction = {
      amount: BigNumber(1),
      recipient: "random recipient",
      family: "ton",
      fees: BigNumber(0),
      comment: { text: "random comment for unit test" },
    } as Transaction;
    const status = await getTransactionStatus(account, transaction);
    expect(status.errors.transaction).not.toBeDefined();

    expect(spiedValidateMemo).toHaveBeenCalledWith(transaction.comment);
  });

  it("should set error on transaction when comment is invalidated", async () => {
    spiedValidateMemo.mockReturnValue(false);

    const account = {
      balance: new BigNumber(DEFAULT_MINIMUM_REQUIRED_BALANCE),
      currency: { id: "ton", name: "ton" },
    } as TonAccount;
    const transaction = {
      amount: BigNumber(1),
      recipient: "random recipient",
      family: "ton",
      fees: BigNumber(0),
      comment: { text: "random comment for unit test" },
    } as Transaction;
    const status = await getTransactionStatus(account, transaction);
    expect(status.errors.transaction).toBeInstanceOf(TonCommentInvalid);

    expect(spiedValidateMemo).toHaveBeenCalledWith(transaction.comment);
  });
});
