import React, { Suspense } from "react";
import BigNumber from "bignumber.js";
import { genAccount } from "@ledgerhq/ledger-wallet-framework/mocks/account";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import type { Operation } from "@ledgerhq/types-live";
import { render, screen } from "@tests/test-renderer";
import OperationRow from "~/components/OperationRow";
import OperationsListItem from "LLM/features/OperationsHistory/screens/OperationsList/components/OperationsListItem";

const account = genAccount("cardano-claim-history", {
  currency: getCryptoCurrencyById("cardano"),
  operationsSize: 0,
});

const LABEL = "Rewards claimed";
const NEGATIVE_FEE = /^-\s?0\.17\s?ADA$/;

const operation = (over: Partial<Operation> = {}): Operation => ({
  id: "claim",
  hash: "hash",
  type: "WITHDRAW_UNBONDED",
  value: new BigNumber(170_000),
  fee: new BigNumber(170_000),
  senders: [],
  recipients: [],
  accountId: account.id,
  blockHash: "block",
  blockHeight: 1,
  date: new Date("2025-06-01T12:00:00.000Z"),
  extra: { rewards: "5 ADA" },
  ...over,
});

describe("Cardano claim in the history", () => {
  it("should show the fee of the claim in the list row", () => {
    render(
      <OperationsListItem
        operation={operation()}
        account={account}
        parentAccount={undefined}
        accountByAddress={new Map()}
        isPending={false}
        lastSeenTs={null}
      />,
    );

    expect(screen.getByText(NEGATIVE_FEE)).toBeVisible();
    expect(screen.queryByText("5 ADA")).toBeNull();
  });

  it("should name the claim and show its fee in the legacy row", async () => {
    // The row suspends while the bridge of its family loads.
    render(
      <Suspense fallback={null}>
        <OperationRow operation={operation()} account={account} parentAccount={undefined} isLast />
      </Suspense>,
    );

    expect(await screen.findByTestId("operationRowDate")).toHaveTextContent(new RegExp(LABEL));
    expect(screen.getByText(NEGATIVE_FEE)).toBeVisible();
  });
});
