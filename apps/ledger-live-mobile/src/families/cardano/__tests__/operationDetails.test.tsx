import React from "react";
import BigNumber from "bignumber.js";
import { render, screen, waitFor } from "@tests/test-renderer";
import { getDRep } from "@ledgerhq/live-common/families/cardano/drep";
import { genAccount } from "@ledgerhq/ledger-wallet-framework/mocks/account";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import type {
  CardanoOperation,
  CardanoOperationExtra,
} from "@ledgerhq/live-common/families/cardano/types";
import operationDetails from "../operationDetails";

jest.mock("@ledgerhq/live-common/families/cardano/drep", () => ({
  ...jest.requireActual("@ledgerhq/live-common/families/cardano/drep"),
  getDRep: jest.fn(),
}));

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
  beforeEach(() => {
    jest.mocked(getDRep).mockReset().mockResolvedValue(undefined);
  });

  it("should show the DRep ID and the deposit when the vote goes to a DRep", () => {
    renderExtra({ voteTarget: { type: "drep", dRepId: DREP_ID }, deposit: "2 ADA" });

    expect(screen.getByText("Vote delegated to")).toBeOnTheScreen();
    expect(screen.getByText(DREP_ID)).toBeOnTheScreen();
    expect(screen.getByText("Deposit")).toBeOnTheScreen();
    expect(screen.getByText("2 ADA")).toBeOnTheScreen();
    expect(screen.queryByText("[object Object]")).not.toBeOnTheScreen();
  });

  it("should show the DRep name above its ID when the DRep has a name", async () => {
    jest
      .mocked(getDRep)
      .mockResolvedValue({ dRepId: DREP_ID, name: "Army of Spies", retired: false });
    renderExtra({ voteTarget: { type: "drep", dRepId: DREP_ID } });

    expect(await screen.findByText("Army of Spies")).toBeOnTheScreen();
    expect(screen.getByText(DREP_ID)).toBeOnTheScreen();
  });

  it.each([
    ["has no name", { dRepId: DREP_ID, retired: false }],
    ["is not known", undefined],
  ])("should show only the DRep ID when the DRep %s", async (_name, dRep) => {
    jest.mocked(getDRep).mockResolvedValue(dRep);
    renderExtra({ voteTarget: { type: "drep", dRepId: DREP_ID } });

    await waitFor(() => expect(getDRep).toHaveBeenCalled());
    expect(screen.getByText(DREP_ID)).toBeOnTheScreen();
    expect(screen.queryByTestId("operation-vote-target-name")).not.toBeOnTheScreen();
  });

  it("should show only the DRep ID when the lookup fails", async () => {
    jest.mocked(getDRep).mockRejectedValue(new Error("boom"));
    renderExtra({ voteTarget: { type: "drep", dRepId: DREP_ID } });

    await waitFor(() => expect(getDRep).toHaveBeenCalled());
    expect(screen.getByText(DREP_ID)).toBeOnTheScreen();
    expect(screen.queryByTestId("operation-vote-target-name")).not.toBeOnTheScreen();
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

  it("should show the claimed amount of a claim in the earned rewards row", () => {
    const operation = { ...makeOp({ rewards: "5 ADA" }), type: "WITHDRAW_UNBONDED" as const };

    render(
      <OperationDetailsExtra type="WITHDRAW_UNBONDED" account={account} operation={operation} />,
    );

    expect(screen.getByText("Earned rewards")).toBeOnTheScreen();
    expect(screen.getByText("5 ADA")).toBeOnTheScreen();
  });
});
