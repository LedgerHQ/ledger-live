import React from "react";
import BigNumber from "bignumber.js";
import { render, screen } from "@tests/test-renderer";
import { genAccount } from "@ledgerhq/ledger-wallet-framework/mocks/account";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import type {
  CardanoOperation,
  CardanoOperationExtra,
} from "@ledgerhq/live-common/families/cardano/types";
import operationDetails from "../operationDetails";

const { OperationDetailsExtra } = operationDetails;
const DREP_ID = "drep1ygqgayvx8yzsaj9hprja3l6jy3v4px9z3u8uvecuvm3f92ce7mckx";
const account = genAccount("cardano-opdetails", { currency: getCryptoCurrencyById("cardano") });

const makeOp = (extra: CardanoOperationExtra): CardanoOperation =>
  ({
    id: "op-vote",
    hash: "hash",
    type: "DELEGATE_VOTE",
    value: new BigNumber(2_174_521),
    fee: new BigNumber(174_521),
    senders: [],
    recipients: [],
    accountId: account.id,
    blockHash: "blockHash",
    blockHeight: 1,
    date: new Date(),
    extra,
  }) as CardanoOperation;

const renderExtra = (extra: CardanoOperationExtra) =>
  render(
    <OperationDetailsExtra type="DELEGATE_VOTE" account={account} operation={makeOp(extra)} />,
  );

describe("Cardano operationDetails", () => {
  it("should show the DRep ID and the deposit when the vote goes to a DRep", () => {
    renderExtra({ voteTarget: { type: "drep", dRepId: DREP_ID }, deposit: "2 ADA" });

    expect(screen.getByText("Vote delegated to")).toBeOnTheScreen();
    expect(screen.getByText(DREP_ID)).toBeOnTheScreen();
    expect(screen.getByText("Deposit")).toBeOnTheScreen();
    expect(screen.getByText("2 ADA")).toBeOnTheScreen();
    expect(screen.queryByText("[object Object]")).not.toBeOnTheScreen();
  });

  it.each([
    ["abstain", "Always Abstain"],
    ["noConfidence", "Always No Confidence"],
  ] as const)("should show %s as %s when the vote has a fixed target", (type, label) => {
    renderExtra({ voteTarget: { type } });

    expect(screen.getByText("Vote delegated to")).toBeOnTheScreen();
    expect(screen.getByText(label)).toBeOnTheScreen();
  });

  it("should show no vote target row when the operation has no vote target", () => {
    renderExtra({ memo: "hello" });

    expect(screen.getByText("hello")).toBeOnTheScreen();
    expect(screen.queryByText("Vote delegated to")).not.toBeOnTheScreen();
  });

  it("should show no vote target row when the operation has no extra", () => {
    renderExtra(undefined as unknown as CardanoOperationExtra);

    expect(screen.queryByText("Vote delegated to")).not.toBeOnTheScreen();
  });
});
