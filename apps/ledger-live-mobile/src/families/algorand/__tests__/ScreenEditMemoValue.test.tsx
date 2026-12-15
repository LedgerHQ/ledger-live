import React from "react";
import BigNumber from "bignumber.js";
import { screen } from "@testing-library/react-native";
import { render } from "@tests/test-renderer";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import type { Transaction } from "@ledgerhq/live-common/families/algorand/types";
import { ScreenName } from "~/const";
import { popToScreen } from "~/helpers/navigationHelpers";
import { component as AlgorandEditMemo } from "../ScreenEditMemoValue";

const mockUpdateTransaction = jest.fn((transaction: Transaction, patch: Partial<Transaction>) => {
  return { ...transaction, ...patch };
});

jest.mock("@ledgerhq/live-common/bridge/useAccountBridge", () => {
  return { useAccountBridge: () => ({ updateTransaction: mockUpdateTransaction }) };
});
jest.mock("~/helpers/navigationHelpers", () => {
  return { ...jest.requireActual("~/helpers/navigationHelpers"), popToScreen: jest.fn() };
});

const mockPopToScreen = jest.mocked(popToScreen);

const account = {
  id: "algorand-account",
  currency: getCryptoCurrencyById("algorand"),
};

const makeTransaction = (patch: Partial<Transaction> = {}) => {
  return {
    family: "algorand",
    mode: "send",
    amount: new BigNumber(0),
    recipient: "",
    useAllAmount: false,
    ...patch,
  } as Transaction;
};

const renderScreen = (transaction: Transaction) => {
  const navigation = {};
  const route = { params: { account, transaction } };

  return {
    navigation,
    ...render(<AlgorandEditMemo navigation={navigation as never} route={route as never} />),
  };
};

describe("algorand ScreenEditMemoValue", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("writes the typed memo to memo, memoType and memoValue when validating", async () => {
    const transaction = makeTransaction();
    const { navigation, user } = renderScreen(transaction);

    await user.type(screen.getByDisplayValue(""), "invoice 42");
    await user.press(screen.getByText("Validate memo"));

    expect(mockUpdateTransaction).toHaveBeenCalledWith(transaction, {
      memo: "invoice 42",
      memoType: "note",
      memoValue: "invoice 42",
    });
    expect(mockPopToScreen).toHaveBeenCalledWith(
      navigation,
      ScreenName.SendSummary,
      expect.objectContaining({
        accountId: "algorand-account",
        transaction: expect.objectContaining({
          memo: "invoice 42",
          memoType: "note",
          memoValue: "invoice 42",
        }),
      }),
    );
  });

  it("clears every memo field when the input is emptied", async () => {
    const { user } = renderScreen(
      makeTransaction({
        memo: "to clear",
        memoType: "note",
        memoValue: "to clear",
      }),
    );

    await user.clear(screen.getByDisplayValue("to clear"));
    await user.press(screen.getByText("Validate memo"));

    expect(mockUpdateTransaction).toHaveBeenCalledWith(expect.anything(), {
      memo: undefined,
      memoType: null,
      memoValue: undefined,
    });
  });
});
