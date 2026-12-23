import { act, renderHook } from "tests/testSetup";
import type { ChangeEvent } from "react";
import BigNumber from "bignumber.js";
import type { Transaction, TransactionStatus } from "@ledgerhq/live-common/generated/types";
import { genAccount } from "@ledgerhq/ledger-wallet-framework/mocks/account";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { useAmountInput } from "../useAmountInput";

jest.mock("@ledgerhq/live-common/flows/send/amount/SendAmountDisplayModeContext", () => ({
  useSendAmountDisplayMode: () => ({
    displayMode: "crypto",
    setDisplayMode: jest.fn(),
    isFiatModeAvailable: false,
  }),
}));

const UPDATE_DELAY_MS = 500;
const TRON_ACCOUNT = genAccount("tron", { currency: getCryptoCurrencyById("tron") });

describe("useAmountInput", () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  const typeAmount = () => {
    const onUpdateTransaction = jest.fn();
    const { result } = renderHook(() =>
      useAmountInput({
        account: TRON_ACCOUNT,
        parentAccount: null,
        transaction: { amount: new BigNumber(0) } as Transaction,
        status: { amount: new BigNumber(0) } as TransactionStatus,
        onUpdateTransaction,
      }),
    );
    expect(result.current.updatePending).toBe(false);
    act(() =>
      result.current.onAmountChange({
        target: { value: "1" },
      } as ChangeEvent<HTMLInputElement>),
    );
    return { result, onUpdateTransaction };
  };

  it("is pending until the typed amount reaches the transaction", () => {
    const { result, onUpdateTransaction } = typeAmount();
    expect(result.current.updatePending).toBe(true);
    expect(onUpdateTransaction).not.toHaveBeenCalled();

    act(() => jest.advanceTimersByTime(UPDATE_DELAY_MS));

    expect(onUpdateTransaction).toHaveBeenCalledTimes(1);
    expect(result.current.updatePending).toBe(false);
  });

  it("is no longer pending once the update is cancelled", () => {
    const { result, onUpdateTransaction } = typeAmount();

    act(() => result.current.cancelPendingUpdates());
    expect(result.current.updatePending).toBe(false);

    act(() => jest.advanceTimersByTime(UPDATE_DELAY_MS));
    expect(onUpdateTransaction).not.toHaveBeenCalled();
  });
});
