import React from "react";
import { Route, Routes, useLocation } from "react-router";
import { genAccount, genTokenAccount } from "@ledgerhq/ledger-wallet-framework/mocks/account";
import { usdcToken } from "@ledgerhq/live-common/modularDrawer/__mocks__/currencies.mock";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import type { Account } from "@ledgerhq/types-live";
import { calTokensHandler } from "tests/handlers/calTokens";
import { server } from "tests/server";
import { render, screen, waitFor, within, withFlagOverrides } from "tests/testSetup";
import { getAccountUrl } from "~/renderer/utils";
import AccountDetailRoute from "../AccountDetailRoute";
import { accountDetailState } from "./accountDetailState";

jest.mock("@ledgerhq/live-common/bridge/react/index", () => ({
  ...jest.requireActual("@ledgerhq/live-common/bridge/react/index"),
  SyncOneAccountOnMount: () => null,
}));

const ethRoot = genAccount("account-detail-transactions-eth", {
  currency: getCryptoCurrencyById("ethereum"),
  operationsSize: 2,
  subAccountsCount: 0,
});
const usdcAccount = genTokenAccount(0, ethRoot, usdcToken);
const ethAccount: Account = { ...ethRoot, subAccounts: [usdcAccount] };
const otherEthAccount = genAccount("account-detail-transactions-other", {
  currency: getCryptoCurrencyById("ethereum"),
  operationsSize: 5,
  subAccountsCount: 0,
});
const emptyBtcAccount = genAccount("account-detail-transactions-empty", {
  currency: getCryptoCurrencyById("bitcoin"),
  operationsSize: 0,
});

function HistoryPage() {
  const { pathname, search } = useLocation();
  return <div data-testid="history-page">{`${pathname}${search}`}</div>;
}

const heldAccounts = [ethAccount, otherEthAccount, emptyBtcAccount];

async function renderAccount(account: Account) {
  const model = await accountDetailState(heldAccounts);
  return render(
    <Routes>
      <Route path="/account/:id/*" element={<AccountDetailRoute />} />
      <Route path="/history" element={<HistoryPage />} />
    </Routes>,
    {
      initialRoute: getAccountUrl(account.id),
      initialState: {
        ...withFlagOverrides({ accountDetail: { enabled: true } }),
        accounts: heldAccounts,
        ...model,
      },
    },
  );
}

describe("AccountDetail transactions", () => {
  beforeEach(() => {
    server.use(calTokensHandler([usdcToken]));
  });

  it("lists the 3 latest operations of the account and its tokens", async () => {
    await renderAccount(ethAccount);
    const latestHashes = [...ethRoot.operations, ...usdcAccount.operations]
      .sort((a, b) => b.date.getTime() - a.date.getTime())
      .slice(0, 3)
      .map(({ hash }) => hash);

    const section = await screen.findByTestId("account-detail-transactions-section");
    await waitFor(() =>
      expect(within(section).getAllByTestId(/^history-operation-row-/)).toHaveLength(3),
    );

    expect(
      within(section)
        .getAllByTestId(/^history-operation-row-/)
        .map(row => row.dataset.testid),
    ).toEqual(latestHashes.map(hash => expect.stringContaining(hash)));
  });

  it("opens the history scoped to the account from the section header", async () => {
    const { user } = await renderAccount(ethAccount);

    await user.click(await screen.findByTestId("account-detail-transactions-header"));

    const ids = encodeURIComponent(`${ethAccount.id},${usdcAccount.id}`);
    expect(await screen.findByTestId("history-page")).toHaveTextContent(
      `/history?accountIds=${ids}`,
    );
  });

  it("hides the section when the account has no operations", async () => {
    await renderAccount(emptyBtcAccount);

    expect(await screen.findByTestId("account-detail-layout")).toBeVisible();
    expect(screen.queryByTestId("account-detail-transactions-section")).not.toBeInTheDocument();
  });
});
