import React from "react";
import BigNumber from "bignumber.js";
import { screen } from "@testing-library/react-native";
import { render } from "@tests/test-renderer";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import type { Account } from "@ledgerhq/types-live";
import type { Transaction } from "@ledgerhq/live-common/families/algorand/types";
import AlgorandMemoTagSummary from "../MemoTagSummary";

jest.mock("@react-navigation/native", () => ({
  ...jest.requireActual("@react-navigation/native"),
  useNavigation: () => ({ navigate: jest.fn() }),
  useRoute: () => ({ params: {} }),
}));

const account = {
  id: "algorand-account",
  currency: getCryptoCurrencyById("algorand"),
} as unknown as Account;

const transaction = {
  family: "algorand",
  mode: "send",
  amount: new BigNumber(0),
  recipient: "",
  useAllAmount: false,
  memoType: "note",
  memoValue: "invoice 42",
} as Transaction;

describe("algorand MemoTagSummary", () => {
  it("shows the note memo of the transaction", () => {
    render(
      <AlgorandMemoTagSummary
        account={account}
        transaction={transaction}
        navigation={{} as never}
        route={{} as never}
      />,
    );

    expect(screen.getByTestId("summary-memo-tag")).toHaveTextContent("invoice 42");
  });
});
