import React from "react";
import BigNumber from "bignumber.js";
import { genAccount } from "@ledgerhq/ledger-wallet-framework/mocks/account";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import type { Account } from "@ledgerhq/types-live";
import { render, screen, withFlagOverrides } from "tests/testSetup";
import { getAccountUrl } from "~/renderer/utils";
import Page from "LLD/components/Page";
import { accountDetailState } from "./accountDetailState";

const mockSwapCatalog: { ids: string[]; isResolved: boolean } = { ids: [], isResolved: true };

jest.mock("@ledgerhq/live-common/exchange/swap/hooks/index", () => ({
  ...jest.requireActual("@ledgerhq/live-common/exchange/swap/hooks/index"),
  useFetchCurrencyAll: () => ({
    data: mockSwapCatalog.ids,
    isResolved: mockSwapCatalog.isResolved,
  }),
}));

jest.mock("~/renderer/screens/dashboard/components/SwapWebViewEmbedded", () => ({
  __esModule: true,
  default: ({ initialSwapState }: { initialSwapState?: object }) => (
    <div data-testid="swap-webview-embedded">{JSON.stringify(initialSwapState)}</div>
  ),
}));

const SWAP_CONSOLE = "swap-webview-embedded";

const btcAccount: Account = {
  ...genAccount("account-detail-swap-console-btc", {
    currency: getCryptoCurrencyById("bitcoin"),
  }),
  balance: new BigNumber(100000),
  spendableBalance: new BigNumber(100000),
};

const hypercoreAccount: Account = {
  ...genAccount("account-detail-swap-console-hypercore", {
    currency: getCryptoCurrencyById("hypercore"),
  }),
  balance: new BigNumber(100000),
  spendableBalance: new BigNumber(100000),
};

async function renderAccountPage({
  account = btcAccount,
  isAccountDetailEnabled = true,
  initialRoute = getAccountUrl(account.id),
  lwdSwapConsoleAbtest,
}: {
  account?: Account;
  isAccountDetailEnabled?: boolean;
  initialRoute?: string;
  lwdSwapConsoleAbtest?: { enabled: boolean; params: { console: boolean; quickAction: boolean } };
} = {}) {
  const model = await accountDetailState([account]);
  return render(
    <Page>
      <div />
    </Page>,
    {
      initialRoute,
      initialState: {
        ...withFlagOverrides({
          accountDetail: { enabled: isAccountDetailEnabled },
          ptxSwapLiveAppOnPortfolio: { enabled: true },
          currencyHypercore: { enabled: true },
          ...(lwdSwapConsoleAbtest ? { lwdSwapConsoleAbtest } : {}),
        }),
        accounts: [account],
        ...model,
      },
    },
  );
}

const swapState = () => JSON.parse(screen.getByTestId(SWAP_CONSOLE).textContent ?? "{}");

describe("AccountDetail swap console", () => {
  beforeAll(() => {
    Element.prototype.scrollTo = jest.fn();
  });

  beforeEach(() => {
    mockSwapCatalog.ids = ["bitcoin"];
    mockSwapCatalog.isResolved = true;
  });

  it("shows the swap console prefilled with the account and its currency", async () => {
    await renderAccountPage();

    expect(await screen.findByTestId(SWAP_CONSOLE)).toBeInTheDocument();
    expect(swapState()).toEqual(
      expect.objectContaining({
        defaultAccountId: btcAccount.id,
        defaultCurrency: { toCurrencyId: "bitcoin" },
      }),
    );
  });

  it("hides the swap console when the account detail flag is off", async () => {
    await renderAccountPage({ isAccountDetailEnabled: false });

    expect(screen.queryByTestId(SWAP_CONSOLE)).toBeNull();
  });

  it("hides the swap console once the catalog resolves without any asset of the account", async () => {
    mockSwapCatalog.ids = ["ethereum"];

    await renderAccountPage();

    expect(screen.queryByTestId(SWAP_CONSOLE)).toBeNull();
  });

  it("hides the swap console on a hypercore account even when the catalog lists it", async () => {
    mockSwapCatalog.ids = ["hypercore"];

    await renderAccountPage({ account: hypercoreAccount });

    expect(screen.queryByTestId(SWAP_CONSOLE)).toBeNull();
  });

  it("hides the swap console on a hypercore account while the catalog is not resolved yet", async () => {
    mockSwapCatalog.ids = [];
    mockSwapCatalog.isResolved = false;

    await renderAccountPage({ account: hypercoreAccount });

    expect(screen.queryByTestId(SWAP_CONSOLE)).toBeNull();
  });

  it("keeps the swap console while the catalog is not resolved yet", async () => {
    mockSwapCatalog.ids = [];
    mockSwapCatalog.isResolved = false;

    await renderAccountPage();

    expect(await screen.findByTestId(SWAP_CONSOLE)).toBeInTheDocument();
  });

  it.each(["/", "/analytics", "/asset/bitcoin"])(
    "keeps the swap console on %s when account detail is on",
    async route => {
      await renderAccountPage({ initialRoute: route });

      expect(await screen.findByTestId(SWAP_CONSOLE)).toBeVisible();
    },
  );

  it("hides the asset page swap console when the A/B test turns it off", async () => {
    await renderAccountPage({
      initialRoute: "/asset/bitcoin",
      lwdSwapConsoleAbtest: { enabled: true, params: { console: false, quickAction: true } },
    });

    expect(screen.queryByTestId(SWAP_CONSOLE)).toBeNull();
  });

  it.each(["/", "/analytics"])(
    "keeps the swap console on %s when the asset page A/B test turns the console off",
    async route => {
      await renderAccountPage({
        initialRoute: route,
        lwdSwapConsoleAbtest: { enabled: true, params: { console: false, quickAction: true } },
      });

      expect(await screen.findByTestId(SWAP_CONSOLE)).toBeVisible();
    },
  );
});
