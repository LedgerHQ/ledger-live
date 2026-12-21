import React from "react";
import BigNumber from "bignumber.js";
import { Route, Routes, useLocation } from "react-router";
import { genAccount, genTokenAccount } from "@ledgerhq/ledger-wallet-framework/mocks/account";
import { usdcToken } from "@ledgerhq/live-common/modularDrawer/__mocks__/currencies.mock";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import type { Account, DistributionItem } from "@ledgerhq/types-live";
import { render, screen, within, withFlagOverrides } from "tests/testSetup";
import { getAccountUrl } from "~/renderer/utils";
import AccountDetailRoute from "../AccountDetailRoute";

jest.mock("@ledgerhq/live-common/bridge/react/index", () => ({
  ...jest.requireActual("@ledgerhq/live-common/bridge/react/index"),
  SyncOneAccountOnMount: () => null,
}));

const mockUseDistribution = jest.fn();

jest.mock("~/renderer/actions/general", () => ({
  ...jest.requireActual("~/renderer/actions/general"),
  useDistribution: (...args: unknown[]) => mockUseDistribution(...args),
}));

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
const assetHubAccount = genAccount("account-detail-assets-asset-hub", {
  currency: getCryptoCurrencyById("assethub_polkadot"),
  operationsSize: 1,
  subAccountsCount: 0,
});

function groupedDistribution(account: Account, metaCurrencyId: string, slug: string) {
  const item = {
    currency: getCryptoCurrencyById(metaCurrencyId),
    accounts: [account],
    networks: [{ currency: account.currency, accounts: [account], amount: 1, countervalue: 1 }],
    metaCurrencyId,
    slug,
  } as unknown as DistributionItem;
  return { list: [item], bySlug: { [slug]: item }, isLoading: false };
}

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
    mockUseDistribution.mockReturnValue({ list: [], bySlug: {}, isLoading: false });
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

    expect(screen.getByTestId("current-path")).toHaveTextContent("/asset/ethereum");
  });

  it("opens the asset detail of the token when its row is clicked", async () => {
    const { user } = renderAccount(ethAccountWithToken);

    const section = await screen.findByTestId("account-detail-assets");
    await user.click(within(section).getByText("USD Coin"));

    expect(screen.getByTestId("current-path")).toHaveTextContent(
      `/asset/${encodeURIComponent(usdcToken.id)}`,
    );
  });

  it("opens the asset detail of the aggregated asset when the coin is bridged on another network", async () => {
    mockUseDistribution.mockReturnValue(groupedDistribution(baseAccount, "ethereum", "ethereum"));
    const { user } = renderAccount(baseAccount);

    const section = await screen.findByTestId("account-detail-assets");
    await user.click(within(section).getByText(baseAccount.currency.name));

    expect(screen.getByTestId("current-path")).toHaveTextContent("/asset/ethereum");
  });

  it("opens the Polkadot asset detail from an Asset Hub account", async () => {
    mockUseDistribution.mockReturnValue(
      groupedDistribution(assetHubAccount, "polkadot", "polkadot"),
    );
    const { user } = renderAccount(assetHubAccount);

    const section = await screen.findByTestId("account-detail-assets");
    await user.click(within(section).getByText(assetHubAccount.currency.name));

    expect(screen.getByTestId("current-path")).toHaveTextContent("/asset/polkadot");
  });

  it("is hidden for an account without activity", async () => {
    renderAccount(emptyEthAccount);

    expect(await screen.findByTestId("account-detail-layout")).toBeVisible();
    expect(screen.queryByTestId("account-detail-assets")).not.toBeInTheDocument();
  });
});
