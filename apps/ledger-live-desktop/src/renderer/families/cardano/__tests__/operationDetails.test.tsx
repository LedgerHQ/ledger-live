import React from "react";
import BigNumber from "bignumber.js";
import { render, screen, waitFor } from "tests/testSetup";
import { getAccountBridge } from "@ledgerhq/live-common/bridge/index";
import { genAccount } from "@ledgerhq/ledger-wallet-framework/mocks/account";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import type {
  CardanoAccount,
  CardanoOperation,
  CardanoOperationExtra,
} from "@ledgerhq/live-common/families/cardano/types";
import { getDRep } from "@ledgerhq/live-common/families/cardano/drep";
import { OperationDetails } from "~/renderer/drawers/OperationDetails";
import { importLLDCoinFamily } from "~/renderer/families";
import { AFTER_ONBOARDING_STATE } from "~/renderer/reducers/settings";

jest.mock("@ledgerhq/live-common/families/cardano/drep", () => ({
  ...jest.requireActual("@ledgerhq/live-common/families/cardano/drep"),
  getDRep: jest.fn(),
}));

const currency = getCryptoCurrencyById("cardano");
const DREP_ID = "drep1ygqgayvx8yzsaj9hprja3l6jy3v4px9z3u8uvecuvm3f92ce7mckx";

const makeAccount = (extra: CardanoOperationExtra): CardanoAccount => {
  const account = { ...genAccount("cardano-opdetails", { currency }) } as CardanoAccount;
  const operation = {
    id: `${account.id}-vote`,
    hash: "opHash",
    type: "DELEGATE_VOTE",
    value: new BigNumber(2_174_521),
    fee: new BigNumber(174_521),
    senders: ["addr1sender"],
    recipients: [],
    blockHash: "blockHash",
    blockHeight: 100,
    accountId: account.id,
    date: new Date("2026-01-01T10:00:00Z"),
    extra,
  } as CardanoOperation;
  account.operations = [operation];
  account.pendingOperations = [];
  return account;
};

const renderDrawer = (account: CardanoAccount) =>
  render(<OperationDetails operationId={account.operations[0].id} accountId={account.id} />, {
    initialState: {
      accounts: [account],
      settings: AFTER_ONBOARDING_STATE,
    },
  });

describe("Cardano OperationDetails drawer", () => {
  beforeEach(() => {
    jest.mocked(getDRep).mockReset().mockResolvedValue(undefined);
  });

  // Preload the family and the account bridge so the drawer does not suspend on first render.
  beforeAll(async () => {
    await importLLDCoinFamily("cardano");
    await getAccountBridge(makeAccount({}));
  });

  it("should show the DRep ID and the deposit when the vote goes to a DRep", async () => {
    renderDrawer(makeAccount({ voteTarget: { type: "drep", dRepId: DREP_ID }, deposit: "2 ADA" }));

    expect(await screen.findByTestId("transaction-type")).toHaveTextContent("Vote delegated");
    expect(screen.getByText("Vote delegated to")).toBeVisible();
    expect(screen.getByTestId("operation-vote-target")).toHaveTextContent(DREP_ID);
    expect(screen.getByText("Deposit")).toBeVisible();
    expect(screen.getByText("2 ADA")).toBeVisible();
  });

  it("should show the DRep name above its ID when the DRep has a name", async () => {
    jest
      .mocked(getDRep)
      .mockResolvedValue({ dRepId: DREP_ID, name: "Army of Spies", retired: false });
    renderDrawer(makeAccount({ voteTarget: { type: "drep", dRepId: DREP_ID } }));

    expect(await screen.findByTestId("operation-vote-target-name")).toHaveTextContent(
      "Army of Spies",
    );
    expect(screen.getByTestId("operation-vote-target")).toHaveTextContent(DREP_ID);
  });

  it.each([
    ["has no name", { dRepId: DREP_ID, retired: false }],
    ["is not known", undefined],
  ])("should show only the DRep ID when the DRep %s", async (_name, dRep) => {
    jest.mocked(getDRep).mockResolvedValue(dRep);
    renderDrawer(makeAccount({ voteTarget: { type: "drep", dRepId: DREP_ID } }));

    expect(await screen.findByTestId("operation-vote-target")).toHaveTextContent(DREP_ID);
    await waitFor(() => expect(getDRep).toHaveBeenCalled());
    expect(screen.queryByTestId("operation-vote-target-name")).not.toBeInTheDocument();
  });

  it("should show only the DRep ID when the lookup fails", async () => {
    jest.mocked(getDRep).mockRejectedValue(new Error("boom"));
    renderDrawer(makeAccount({ voteTarget: { type: "drep", dRepId: DREP_ID } }));

    expect(await screen.findByTestId("operation-vote-target")).toHaveTextContent(DREP_ID);
    await waitFor(() => expect(getDRep).toHaveBeenCalled());
    expect(screen.queryByTestId("operation-vote-target-name")).not.toBeInTheDocument();
  });

  it.each([
    ["abstain", "Always Abstain"],
    ["noConfidence", "Always No Confidence"],
  ] as const)("should show %s as %s when the vote has a fixed target", async (type, label) => {
    renderDrawer(makeAccount({ voteTarget: { type } }));

    expect(await screen.findByText("Vote delegated to")).toBeVisible();
    expect(screen.getByTestId("operation-vote-target")).toHaveTextContent(label);
  });

  it("should show no vote target row when the operation has no vote target", async () => {
    renderDrawer(makeAccount({ memo: "hello" }));

    expect(await screen.findByText("hello")).toBeVisible();
    expect(screen.queryByText("Vote delegated to")).not.toBeInTheDocument();
  });

  it("should show no vote target row when the operation has no extra", async () => {
    renderDrawer(makeAccount(undefined as unknown as CardanoOperationExtra));

    expect(await screen.findByTestId("transaction-type")).toHaveTextContent("Vote delegated");
    expect(screen.queryByText("Vote delegated to")).not.toBeInTheDocument();
  });
});
