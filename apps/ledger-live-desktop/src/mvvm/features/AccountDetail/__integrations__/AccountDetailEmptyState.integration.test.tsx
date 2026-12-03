import React from "react";
import BigNumber from "bignumber.js";
import { Route, Routes } from "react-router";
import { getEnv, setEnv } from "@shared/env";
import { genAccount } from "@ledgerhq/ledger-wallet-framework/mocks/account";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import type { Account, Operation } from "@ledgerhq/types-live";
import { act, render, screen, withFlagOverrides } from "tests/testSetup";
import { updateAccount } from "~/renderer/actions/accounts";
import { getAccountUrl } from "~/renderer/utils";
import AccountDetailRoute from "../AccountDetailRoute";
import { accountDetailState } from "./accountDetailState";

jest.mock("@ledgerhq/live-common/bridge/react/index", () => ({
  ...jest.requireActual("@ledgerhq/live-common/bridge/react/index"),
  SyncOneAccountOnMount: () => null,
}));

jest.mock("LLD/hooks/useStake", () => ({
  useStake: () => ({
    getCanStakeCurrency: () => false,
    getCanStakeUsingLedgerLive: () => false,
    getRouteToPlatformApp: () => null,
  }),
}));

const EMPTY_STATE = "account-detail-empty-state";
const ASSETS = "account-detail-assets";

const usedAccount = genAccount("account-detail-empty-state-eth", {
  currency: getCryptoCurrencyById("ethereum"),
  operationsSize: 2,
  subAccountsCount: 0,
});

const emptied = (account: Account): Account => ({
  ...account,
  balance: new BigNumber(0),
  spendableBalance: new BigNumber(0),
});

const neverUsedAccount: Account = {
  ...emptied(usedAccount),
  operations: [],
  operationsCount: 0,
  pendingOperations: [],
  used: false,
};

async function renderAccount(account: Account) {
  const model = await accountDetailState([account]);
  return render(
    <Routes>
      <Route path="/account/:id/*" element={<AccountDetailRoute />} />
    </Routes>,
    {
      initialRoute: getAccountUrl(account.id),
      withRampCatalog: true,
      initialState: {
        ...withFlagOverrides({ accountDetail: { enabled: true } }),
        accounts: [account],
        ...model,
      },
    },
  );
}

describe("AccountDetail empty state", () => {
  const originalMockEnv = getEnv("MOCK");

  afterEach(() => {
    setEnv("MOCK", originalMockEnv);
  });

  it("replaces the sections with the empty state for a never used account", async () => {
    await renderAccount(neverUsedAccount);

    expect(await screen.findByTestId(EMPTY_STATE)).toBeVisible();
    expect(screen.getByText("No activity yet")).toBeVisible();
    expect(
      await screen.findByText("Start by adding funds through Receive, Swap or Buy."),
    ).toBeVisible();
    expect(screen.queryByTestId(ASSETS)).toBeNull();
    expect(screen.getByTestId("account-detail-hero")).toBeVisible();
  });

  it("keeps the sections for an account used then emptied", async () => {
    await renderAccount(emptied(usedAccount));

    expect(await screen.findByTestId(ASSETS)).toBeVisible();
    expect(screen.queryByTestId(EMPTY_STATE)).toBeNull();
  });

  it("leaves the empty state once a first transaction is pending", async () => {
    const [pending]: Operation[] = usedAccount.operations;
    await renderAccount({ ...neverUsedAccount, pendingOperations: [pending] });

    expect(await screen.findByTestId(ASSETS)).toBeVisible();
    expect(screen.queryByTestId(EMPTY_STATE)).toBeNull();
  });

  it("leaves the empty state when a sync brings a balance before any operation", async () => {
    setEnv("MOCK", "1");
    const { store } = await renderAccount(neverUsedAccount);

    expect(await screen.findByTestId(EMPTY_STATE)).toBeVisible();

    await act(() => {
      store.dispatch(
        updateAccount({
          id: neverUsedAccount.id,
          balance: new BigNumber(1),
          spendableBalance: new BigNumber(1),
        }),
      );
    });

    expect(await screen.findByTestId(ASSETS)).toBeVisible();
    expect(screen.queryByTestId(EMPTY_STATE)).toBeNull();
  });
});
