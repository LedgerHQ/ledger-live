import React, { Suspense } from "react";
import { useTranslation } from "react-i18next";
import BigNumber from "bignumber.js";
import { render, screen, waitFor } from "tests/testSetup";
import { getAccountBridge } from "@ledgerhq/live-common/bridge/index";
import { genAccount } from "@ledgerhq/ledger-wallet-framework/mocks/account";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { mockTokenCurrency } from "@domain/entity-currency-token/schema.mock";
import { TokenCurrencyIdSchema } from "@domain/entity-currency-token";
import { encodeTokenAccountId } from "@ledgerhq/ledger-wallet-framework/account/index";
import type { TokenAccount } from "@ledgerhq/types-live";
import type {
  CardanoAccount,
  CardanoOperation,
  CardanoOperationExtra,
} from "@ledgerhq/live-common/families/cardano/types";
import { getDRep } from "@ledgerhq/live-common/families/cardano/drep";
import { OperationDetails } from "~/renderer/drawers/OperationDetails";
import OperationComponent from "~/renderer/components/OperationsList/Operation";
import { OperationRow } from "LLD/features/History/components/OperationRow";
import type { OperationRow as OperationRowType } from "LLD/features/History/types";
import { importLLDCoinFamily } from "~/renderer/families";
import { AFTER_ONBOARDING_STATE } from "~/renderer/reducers/settings";

jest.mock("@ledgerhq/live-common/families/cardano/drep", () => ({
  ...jest.requireActual("@ledgerhq/live-common/families/cardano/drep"),
  getDRep: jest.fn(),
}));

const currency = getCryptoCurrencyById("cardano");
const DREP_ID = "drep1ygqgayvx8yzsaj9hprja3l6jy3v4px9z3u8uvecuvm3f92ce7mckx";
const TOKEN = mockTokenCurrency({
  id: TokenCurrencyIdSchema.parse("cardano/native/abc123"),
  parentCurrencyId: currency.id,
  contractAddress: "abc123",
  tokenType: "native",
  name: "Test Token",
  ticker: "TST",
  units: [{ name: "Test Token", code: "TST", magnitude: 0 }],
});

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

    const name = await screen.findByTestId("operation-vote-target-name");
    const id = screen.getByTestId("operation-vote-target");
    const column = screen.getByTestId("operation-vote-target-drep");

    expect(name).toHaveTextContent("Army of Spies");
    expect(id).toHaveTextContent(DREP_ID);
    expect(column).toHaveClass("flex-col");
    expect(column.firstElementChild).toBe(name);
    expect(column).toContainElement(id);
  });

  it("should show a token operation of a Cardano account without a vote target row", async () => {
    const account = makeAccount({});
    const tokenAccountId = encodeTokenAccountId(account.id, TOKEN);
    const tokenOperation = {
      ...account.operations[0],
      id: `${tokenAccountId}-token-in`,
      accountId: tokenAccountId,
      type: "IN",
      extra: {},
    } as CardanoOperation;
    const tokenAccount = {
      type: "TokenAccount",
      id: tokenAccountId,
      parentId: account.id,
      token: TOKEN,
      balance: new BigNumber(1),
      spendableBalance: new BigNumber(1),
      creationDate: new Date(),
      operationsCount: 1,
      operations: [tokenOperation],
      pendingOperations: [],
      swapHistory: [],
    } as unknown as TokenAccount;
    account.subAccounts = [tokenAccount];

    render(
      <OperationDetails
        operationId={tokenOperation.id}
        accountId={tokenAccountId}
        parentId={account.id}
      />,
      { initialState: { accounts: [account], settings: AFTER_ONBOARDING_STATE } },
    );

    expect(await screen.findByTestId("transaction-type")).toBeVisible();
    expect(screen.queryByText("Vote delegated to")).not.toBeInTheDocument();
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

const makeFeeOperationAccount = (extra: CardanoOperationExtra): CardanoAccount => {
  const account = makeAccount(extra);
  const [operation] = account.operations;
  account.operations = [{ ...operation, type: "FEES", value: operation.fee } as CardanoOperation];
  return account;
};

const LegacyList = ({ account }: { account: CardanoAccount }) => {
  const { t } = useTranslation();
  return (
    <Suspense fallback={null}>
      <OperationComponent
        t={t}
        account={account}
        operation={account.operations[0]}
        onOperationClick={() => {}}
      />
    </Suspense>
  );
};

const HistoryRow = ({ account }: { account: CardanoAccount }) => {
  const [operation] = account.operations;
  const row = {
    original: {
      operation,
      account,
      currency: account.currency,
      amount: operation.value.negated(),
      type: "OUT",
      address: "",
      isPending: false,
      isUnread: false,
    },
  } as unknown as OperationRowType;
  return (
    <table>
      <tbody>
        <OperationRow row={row} onRowClick={() => {}} />
      </tbody>
    </table>
  );
};

describe("Cardano reward claim in the history", () => {
  const claim = () => makeFeeOperationAccount({ rewards: "5 ADA" });
  const views = {
    "history row": (account: CardanoAccount) => <HistoryRow account={account} />,
    "legacy list": (account: CardanoAccount) => <LegacyList account={account} />,
  };
  const renderView = (view: keyof typeof views, account: CardanoAccount, discreetMode = false) =>
    render(views[view](account), {
      initialState: {
        accounts: [account],
        settings: AFTER_ONBOARDING_STATE,
        settingsSecurity: { hideBalance: discreetMode },
      },
    });

  beforeAll(async () => {
    await importLLDCoinFamily("cardano");
    await getAccountBridge(makeAccount({}));
  });

  describe.each(["history row", "legacy list"] as const)("in the %s", view => {
    it("should show the claimed amount under the label and the fee as the amount", async () => {
      renderView(view, claim());

      expect(await screen.findByText("Rewards claimed")).toBeVisible();
      expect(screen.getByText("5 ADA")).toBeVisible();
      expect(screen.getByText(/^-\s?0\.17\d*\sADA$/)).toBeVisible();
    });

    it("should hide the claimed amount in discreet mode", async () => {
      renderView(view, claim(), true);

      expect(await screen.findByText("Rewards claimed")).toBeVisible();
      expect(screen.queryByText("5 ADA")).toBeNull();
    });

    it("should keep the label of a fee without a withdrawal", async () => {
      renderView(view, makeFeeOperationAccount({}));

      expect(await screen.findByText("Fees")).toBeVisible();
      expect(screen.queryByText("Rewards claimed")).toBeNull();
    });
  });

  it("should show the claimed amount and the fee in the details", async () => {
    renderDrawer(claim());

    expect(await screen.findByTestId("transaction-type")).toHaveTextContent("Rewards claimed");
    expect(screen.getByTestId("operation-type")).toHaveTextContent("Rewards claimed");
    expect(screen.getByTestId("operation-claimed-rewards")).toHaveTextContent("5 ADA");
    expect(screen.getByText("Fee")).toBeVisible();
    expect(screen.getByText(/^0\.174521\sADA$/)).toBeVisible();
    expect(screen.queryByText("Earned rewards")).toBeNull();
  });

  it("should hide the claimed amount of the details in discreet mode", async () => {
    const account = claim();
    render(<OperationDetails operationId={account.operations[0].id} accountId={account.id} />, {
      initialState: {
        accounts: [account],
        settings: AFTER_ONBOARDING_STATE,
        settingsSecurity: { hideBalance: true },
      },
    });

    expect(await screen.findByTestId("operation-claimed-rewards")).toHaveTextContent("***");
  });
});
