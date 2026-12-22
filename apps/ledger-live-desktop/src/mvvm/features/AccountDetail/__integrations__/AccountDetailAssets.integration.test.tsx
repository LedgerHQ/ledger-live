import React from "react";
import BigNumber from "bignumber.js";
import { Route, Routes, useLocation } from "react-router";
import { genAccount, genTokenAccount } from "@ledgerhq/ledger-wallet-framework/mocks/account";
import { usdcToken } from "@ledgerhq/live-common/modularDrawer/__mocks__/currencies.mock";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import type { Account } from "@ledgerhq/types-live";
import { render, screen, waitFor, within, withFlagOverrides } from "tests/testSetup";
import { http, server } from "tests/server";
import { assetsHandler } from "tests/handlers/assets";
import { getAccountUrl } from "~/renderer/utils";
import AccountDetailRoute from "../AccountDetailRoute";

jest.mock("@ledgerhq/live-common/bridge/react/index", () => ({
  ...jest.requireActual("@ledgerhq/live-common/bridge/react/index"),
  SyncOneAccountOnMount: () => null,
}));

const endpoints = { assets: jest.fn<Response | Promise<Response>, [{ request: Request }]>() };

const ethAccount = genAccount("account-detail-assets-eth", {
  currency: getCryptoCurrencyById("ethereum"),
  operationsSize: 1,
  subAccountsCount: 0,
});
const ethAccountWithToken: Account = {
  ...ethAccount,
  subAccounts: [genTokenAccount(0, ethAccount, usdcToken)],
};
const emptyEthAccount: Account = {
  ...genAccount("account-detail-assets-empty-eth", {
    currency: getCryptoCurrencyById("ethereum"),
    operationsSize: 0,
    subAccountsCount: 0,
  }),
  operationsCount: 0,
  balance: new BigNumber(0),
  spendableBalance: new BigNumber(0),
};

const baseAccount = genAccount("account-detail-assets-base", {
  currency: getCryptoCurrencyById("base"),
  operationsSize: 1,
  subAccountsCount: 0,
});
const distributionRequests = () =>
  endpoints.assets.mock.calls.filter(([{ request }]) =>
    new URL(request.url).searchParams.has("currencyIds"),
  );

const CurrentPath = () => <div data-testid="current-path">{useLocation().pathname}</div>;

function renderAccount(account: Account) {
  return render(
    <>
      <Routes>
        <Route path="/account/:id/*" element={<AccountDetailRoute />} />
        <Route path="/asset/*" element={null} />
      </Routes>
      <CurrentPath />
    </>,
    {
      initialRoute: getAccountUrl(account.id),
      initialState: {
        ...withFlagOverrides({ accountDetail: { enabled: true } }),
        accounts: [account],
      },
    },
  );
}

describe("AccountDetail assets section", () => {
  beforeEach(() => {
    endpoints.assets.mockReset().mockImplementation(assetsHandler);
    server.use(
      http.get("https://dada.api.ledger-test.com/v1/assets", endpoints.assets),
      http.get("https://dada.api.ledger.com/v1/assets", endpoints.assets),
    );
  });

  it("lists the native coin and the tokens of the account without a price column", async () => {
    renderAccount(ethAccountWithToken);

    const section = await screen.findByTestId("account-detail-assets");
    expect(within(section).getByText("Assets")).toBeVisible();
    expect(within(section).getByText("Ethereum")).toBeVisible();
    expect(within(section).getByText("USD Coin")).toBeVisible();
    expect(within(section).getByText("Balance")).toBeVisible();
    expect(within(section).getByText("Value")).toBeVisible();
    expect(within(section).queryByText("Price")).not.toBeInTheDocument();
  });

  it("opens the asset detail of the coin when its row is clicked", async () => {
    const { user } = renderAccount(ethAccountWithToken);

    const section = await screen.findByTestId("account-detail-assets");
    await user.click(within(section).getByText("Ethereum"));

    await waitFor(() =>
      expect(screen.getByTestId("current-path")).toHaveTextContent("/asset/ethereum"),
    );
  });

  it("opens the asset detail of the token when its row is clicked", async () => {
    const { user } = renderAccount(ethAccountWithToken);

    const section = await screen.findByTestId("account-detail-assets");
    await user.click(within(section).getByText("USD Coin"));

    await waitFor(() =>
      expect(screen.getByTestId("current-path")).toHaveTextContent(
        `/asset/${encodeURIComponent(usdcToken.id)}`,
      ),
    );
  });

  it("opens the aggregated asset detail when the coin is bridged on another network", async () => {
    const { user } = renderAccount(baseAccount);

    const section = await screen.findByTestId("account-detail-assets");
    await user.click(within(section).getByText(baseAccount.currency.name));

    await waitFor(() =>
      expect(screen.getByTestId("current-path")).toHaveTextContent("/asset/ethereum"),
    );
  });

  it("does not load the asset grouping until a row is clicked", async () => {
    const { user } = renderAccount(baseAccount);

    const section = await screen.findByTestId("account-detail-assets");
    expect(distributionRequests()).toHaveLength(0);

    await user.click(within(section).getByText(baseAccount.currency.name));

    await waitFor(() => expect(distributionRequests()).toHaveLength(1));
  });

  it("waits for the asset grouping before opening the asset detail", async () => {
    let releaseAssets: () => void = () => undefined;
    const assetsReleased = new Promise<void>(resolve => {
      releaseAssets = resolve;
    });
    endpoints.assets.mockImplementation(async args => {
      await assetsReleased;
      return assetsHandler(args);
    });
    const { user } = renderAccount(baseAccount);

    const section = await screen.findByTestId("account-detail-assets");
    await user.click(within(section).getByText(baseAccount.currency.name));
    expect(screen.getByTestId("current-path")).toHaveTextContent(getAccountUrl(baseAccount.id));

    releaseAssets();

    await waitFor(() =>
      expect(screen.getByTestId("current-path")).toHaveTextContent("/asset/ethereum"),
    );
  });

  it("is hidden for an account without activity", async () => {
    renderAccount(emptyEthAccount);

    expect(await screen.findByTestId("account-detail-layout")).toBeVisible();
    expect(screen.queryByTestId("account-detail-assets")).not.toBeInTheDocument();
  });
});
