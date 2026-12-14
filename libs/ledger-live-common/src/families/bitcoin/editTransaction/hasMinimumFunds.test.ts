import type { Account } from "@ledgerhq/types-live";
import type { Transaction as BtcTransaction } from "@ledgerhq/coin-bitcoin/types";
import { buildTransaction } from "@ledgerhq/coin-bitcoin/buildTransaction";
import { getBoundWalletAccount } from "../coinConfig";
import { buildRbfCancelTx, buildRbfSpeedUpTx } from "./buildRbfTransaction";
import { hasMinimumFundsToCancel, hasMinimumFundsToSpeedUp } from "./hasMinimumFunds";

jest.mock("@ledgerhq/coin-bitcoin/buildTransaction", () => ({
  buildTransaction: jest.fn(),
}));
jest.mock("../coinConfig", () => ({
  getBoundWalletAccount: jest.fn(),
}));
jest.mock("./buildRbfTransaction", () => ({
  buildRbfCancelTx: jest.fn(),
  buildRbfSpeedUpTx: jest.fn(),
}));

const mockedBuildTransaction = buildTransaction as jest.Mock;
const mockedBuildRbfCancelTx = buildRbfCancelTx as jest.Mock;
const mockedBuildRbfSpeedUpTx = buildRbfSpeedUpTx as jest.Mock;

const config = { explorer: { url: "https://explorer.test.invalid" } };
const mainAccount = { id: "account" } as Account;
const cancel = { recipient: "cancel" } as BtcTransaction;
const speedUp = { recipient: "speed-up" } as BtcTransaction;
const namedError = (name: string) => Object.assign(new Error(name), { name });
const rbfBuildError = (cause: Error) =>
  Object.assign(new Error("Failed to build RBF transaction", { cause }), { name: "RbfBuildError" });

// The checks are cached per original transaction, so each test replaces its own.
let originalCount = 0;
const newArgs = () => ({
  mainAccount,
  transactionToUpdate: { replaceTxId: `original-${originalCount++}` } as BtcTransaction,
});

describe.each([
  { name: "hasMinimumFundsToCancel", check: hasMinimumFundsToCancel, replacement: cancel },
  { name: "hasMinimumFundsToSpeedUp", check: hasMinimumFundsToSpeedUp, replacement: speedUp },
])("$name", ({ check, replacement }) => {
  beforeEach(() => {
    jest.resetAllMocks();
    (getBoundWalletAccount as jest.Mock).mockReturnValue({ config });
    mockedBuildRbfCancelTx.mockResolvedValue(cancel);
    mockedBuildRbfSpeedUpTx.mockResolvedValue(speedUp);
    mockedBuildTransaction.mockResolvedValue({});
  });

  it("allows the replacement when it builds", async () => {
    await expect(check(newArgs())).resolves.toBe(true);
    expect(mockedBuildTransaction).toHaveBeenCalledWith(
      config,
      expect.any(Function),
      mainAccount,
      replacement,
    );
  });

  it.each(["NotEnoughBalance", "DustLimit"])(
    "refuses the replacement when the build fails with %s",
    async errorName => {
      mockedBuildTransaction.mockRejectedValueOnce(namedError(errorName));

      await expect(check(newArgs())).resolves.toBe(false);
    },
  );

  it("refuses the replacement when its inputs cannot pay the replacement fee", async () => {
    mockedBuildTransaction.mockRejectedValueOnce(rbfBuildError(namedError("RbfInsufficientFunds")));

    await expect(check(newArgs())).resolves.toBe(false);
  });

  it("allows the replacement on an explorer error inside its build and checks again a few seconds later", async () => {
    const args = newArgs();
    const now = Date.now();
    const clock = jest.spyOn(Date, "now").mockReturnValue(now);
    mockedBuildTransaction
      .mockRejectedValueOnce(rbfBuildError(new Error("timeout")))
      .mockRejectedValueOnce(rbfBuildError(namedError("RbfInsufficientFunds")));

    await expect(check(args)).resolves.toBe(true);
    clock.mockReturnValue(now + 10_001);
    await expect(check(args)).resolves.toBe(false);
    expect(mockedBuildTransaction).toHaveBeenCalledTimes(2);
    clock.mockRestore();
  });

  it("builds once for repeated checks of the same original", async () => {
    const args = newArgs();

    await expect(Promise.all([check(args), check(args)])).resolves.toEqual([true, true]);
    await expect(check(args)).resolves.toBe(true);
    expect(mockedBuildTransaction).toHaveBeenCalledTimes(1);
  });

  it("keeps a refusal for repeated checks of the same original", async () => {
    const args = newArgs();
    mockedBuildTransaction.mockRejectedValueOnce(rbfBuildError(namedError("RbfInsufficientFunds")));

    await expect(check(args)).resolves.toBe(false);
    await expect(check(args)).resolves.toBe(false);
    expect(mockedBuildTransaction).toHaveBeenCalledTimes(1);
  });

  it("allows the replacement on a network error inside its build", async () => {
    mockedBuildTransaction.mockRejectedValueOnce(new Error("network error"));

    await expect(check(newArgs())).resolves.toBe(true);
  });

  it("checks a refusal again a few seconds later", async () => {
    const args = newArgs();
    const now = Date.now();
    const clock = jest.spyOn(Date, "now").mockReturnValue(now);
    mockedBuildTransaction.mockRejectedValueOnce(rbfBuildError(namedError("RbfInsufficientFunds")));

    await expect(check(args)).resolves.toBe(false);
    clock.mockReturnValue(now + 10_001);
    await expect(check(args)).resolves.toBe(true);
    expect(mockedBuildTransaction).toHaveBeenCalledTimes(2);
    clock.mockRestore();
  });

  it("refuses when preparing the replacement fails and checks again a few seconds later", async () => {
    const args = newArgs();
    const now = Date.now();
    const clock = jest.spyOn(Date, "now").mockReturnValue(now);
    mockedBuildRbfCancelTx.mockRejectedValueOnce(new Error("network error"));
    mockedBuildRbfSpeedUpTx.mockRejectedValueOnce(new Error("network error"));

    await expect(check(args)).resolves.toBe(false);
    clock.mockReturnValue(now + 10_001);
    await expect(check(args)).resolves.toBe(true);
    clock.mockRestore();
  });

  it("checks again once a minute has passed", async () => {
    const args = newArgs();
    const now = Date.now();
    const clock = jest.spyOn(Date, "now").mockReturnValue(now);

    await expect(check(args)).resolves.toBe(true);
    clock.mockReturnValue(now + 60_001);
    await expect(check(args)).resolves.toBe(true);
    expect(mockedBuildTransaction).toHaveBeenCalledTimes(2);
    clock.mockRestore();
  });

  it("refuses when the replacement cannot be prepared", async () => {
    mockedBuildRbfCancelTx.mockRejectedValueOnce(new Error("Transaction is not RBF-enabled"));
    mockedBuildRbfSpeedUpTx.mockRejectedValueOnce(new Error("Transaction is not RBF-enabled"));

    await expect(check(newArgs())).resolves.toBe(false);
    expect(mockedBuildTransaction).not.toHaveBeenCalled();
  });

  it("allows it when there is no transaction to replace", async () => {
    await expect(check({ mainAccount, transactionToUpdate: {} as BtcTransaction })).resolves.toBe(
      true,
    );
    expect(mockedBuildTransaction).not.toHaveBeenCalled();
  });
});
