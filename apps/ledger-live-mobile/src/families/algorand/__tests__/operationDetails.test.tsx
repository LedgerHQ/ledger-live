import React from "react";
import BigNumber from "bignumber.js";
import { render, screen } from "@tests/test-renderer";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { createFixtureAccount } from "@ledgerhq/live-common/mock/fixtures/cryptoCurrencies";
import type {
  AlgorandAccount,
  AlgorandOperation,
} from "@ledgerhq/live-common/families/algorand/types";
import operationDetails from "../operationDetails";

const { OperationDetailsExtra } = operationDetails;

const account: AlgorandAccount = createFixtureAccount("01", getCryptoCurrencyById("algorand"));

function makeOperation(extra: AlgorandOperation["extra"]): AlgorandOperation {
  return {
    id: "op",
    hash: "",
    type: "OUT",
    value: new BigNumber(0),
    fee: new BigNumber(0),
    senders: [],
    recipients: [],
    blockHeight: 1,
    blockHash: null,
    accountId: account.id,
    date: new Date(),
    extra,
  };
}

describe("Algorand OperationDetailsExtra", () => {
  it("shows the decoded memo of a confirmed operation", () => {
    render(
      <OperationDetailsExtra
        account={account}
        operation={makeOperation({ memo: Buffer.from("hello").toString("base64") })}
      />,
    );

    expect(screen.getByText("hello")).toBeVisible();
  });

  it("hides the memo section when the operation has no memo", () => {
    render(<OperationDetailsExtra account={account} operation={makeOperation({})} />);

    expect(screen.queryByText("Memo")).not.toBeOnTheScreen();
  });
});
