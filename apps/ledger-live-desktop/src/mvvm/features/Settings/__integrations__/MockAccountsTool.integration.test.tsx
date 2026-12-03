import React from "react";
import { Route, Routes, useLocation } from "react-router";
import { within } from "@testing-library/react";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { genAccount } from "@ledgerhq/ledger-wallet-framework/mocks/account";
import { SettingsRoute } from "LLD/features/Settings";
import { INITIAL_STATE as SETTINGS_INITIAL_STATE } from "~/renderer/reducers/settings";
import SectionDeveloper from "~/renderer/screens/settings/sections/Developer";
import { mockStocksResponse } from "@domain/api-aggregated-assets/mock/stocks";
import { HttpResponse, http, server } from "tests/server";
import { render, screen, withFlagOverrides } from "tests/testSetup";

const TOOL_ROUTE = "/settings/debug/mockAccounts";
const LEGACY_TOOL_ROUTE = "/settings/developer/mock-accounts-qa";
const EXISTING_ACCOUNT = genAccount("existing", { currency: getCryptoCurrencyById("dogecoin") });

const stockToken = (slug: string, ticker: string) => ({
  type: "token_currency",
  id: `solana/spl/${slug}`,
  contractAddress: `Xs${ticker}`,
  name: ticker,
  ticker,
  units: [{ code: ticker, name: ticker, magnitude: 8 }],
  standard: "spl",
});

const STOCKS_AS_DADA_SENDS_THEM = {
  ...mockStocksResponse,
  cryptoOrTokenCurrencies: {
    "solana/spl/applex": stockToken("applex", "AAPLX"),
    "solana/spl/teslax": stockToken("teslax", "TSLAX"),
  },
};

function serveStocks() {
  server.use(
    http.get(/\/v1\/assets/, ({ request }) =>
      new URL(request.url).searchParams.get("categories") === "stocks"
        ? HttpResponse.json(STOCKS_AS_DADA_SENDS_THEM)
        : undefined,
    ),
  );
}

function CurrentPath() {
  return <span data-testid="current-path">{useLocation().pathname}</span>;
}

function renderTool(initialRoute = TOOL_ROUTE, isNewSettingsEnabled = true) {
  const legacySettings = (
    <Routes>
      <Route path="developer/*" element={<SectionDeveloper />} />
    </Routes>
  );
  const rendered = render(
    <>
      <Routes>
        <Route path="/settings/*" element={<SettingsRoute legacySettings={legacySettings} />} />
      </Routes>
      <CurrentPath />
    </>,
    {
      initialRoute,
      initialState: {
        ...withFlagOverrides({ newSettings: { enabled: isNewSettingsEnabled } }),
        settings: { ...SETTINGS_INITIAL_STATE, developerMode: true },
        accounts: [EXISTING_ACCOUNT],
      },
    },
  );
  const currencyIds = () => rendered.store.getState().accounts.map(({ currency }) => currency.id);
  const click = (testID: string) => rendered.user.click(screen.getByTestId(testID));
  const clickRow = (testID: string) =>
    rendered.user.click(within(screen.getByTestId(testID)).getByRole("button"));
  const confirm = async () => {
    await click("settings-debug-mock-accounts-confirm-generate");
    await screen.findByTestId("settings-debug-mock-accounts-result");
  };
  return { ...rendered, currencyIds, click, clickRow, confirm };
}

describe("Mock accounts tool", () => {
  it("opens from Generators and goes back to it", async () => {
    const { click, user } = renderTool("/settings/debug/generators");

    await click("settings-debug-entry-mockAccounts");
    expect(screen.getByTestId("current-path")).toHaveTextContent(TOOL_ROUTE);

    await user.click(screen.getByLabelText("Back"));
    expect(screen.getByTestId("current-path")).toHaveTextContent("/settings/debug/generators");
  });

  it("redirects the legacy tool URL to the Debug page", () => {
    renderTool(LEGACY_TOOL_ROUTE);
    expect(screen.getByTestId("current-path")).toHaveTextContent(TOOL_ROUTE);
    expect(screen.getByTestId("settings-debug-tool-mockAccounts")).toBeVisible();
  });

  it("opens the legacy tool URL with new Settings off", async () => {
    const { user } = renderTool(LEGACY_TOOL_ROUTE, false);
    expect(screen.getByTestId("settings-debug-mock-accounts-preset-empty")).toBeVisible();
    await user.click(screen.getByLabelText("Back"));
    expect(screen.getByTestId("current-path")).toHaveTextContent(/^\/settings\/developer$/);
  });

  it.each([
    ["empty", ["ethereum"]],
    ["stablecoins", ["ethereum", "arbitrum", "optimism", "base", "solana", "tron", "algorand"]],
  ])("replaces the accounts with the %s preset", async (preset, expected) => {
    const { clickRow, confirm, currencyIds } = renderTool();

    await clickRow(`settings-debug-mock-accounts-preset-${preset}`);
    await confirm();

    expect(currencyIds()).toEqual(expected);
  });

  it("puts the loaded stocks under one account per network, as many as the button says", async () => {
    serveStocks();
    const { clickRow, confirm, store } = renderTool();
    const stocks = within(screen.getByTestId("settings-debug-mock-accounts-preset-stocks"));

    expect(await stocks.findByRole("button", { name: "Generate 1 stock account" })).toBeEnabled();
    await clickRow("settings-debug-mock-accounts-preset-stocks");
    await confirm();

    expect(screen.getByText("Generated 1 mock account.")).toBeVisible();
    expect(
      store
        .getState()
        .accounts.map(({ currency, subAccounts }) => [currency.id, subAccounts?.length]),
    ).toEqual([["solana", 2]]);
  });

  it("replaces the accounts with the picked currencies", async () => {
    const { click, clickRow, confirm, currencyIds } = renderTool();

    await clickRow("settings-debug-mock-accounts-currencies");
    await click("settings-debug-mock-accounts-currency-bitcoin");
    await click("settings-debug-mock-accounts-picker-done");
    await click("settings-debug-mock-accounts-token-ids-submit");
    await confirm();

    expect(currencyIds()).toEqual(["bitcoin"]);
    expect(screen.getByText("Generated 1 mock account.")).toBeVisible();
  });

  it("keeps the accounts when the replacement is cancelled", async () => {
    const { click, clickRow, currencyIds } = renderTool();

    await clickRow("settings-debug-mock-accounts-preset-random");
    await click("settings-debug-mock-accounts-confirm-cancel");

    expect(currencyIds()).toEqual(["dogecoin"]);
  });

  it("dismisses the result", async () => {
    const { clickRow, confirm, user } = renderTool();
    await clickRow("settings-debug-mock-accounts-preset-empty");
    await confirm();

    await user.click(within(screen.getByRole("status")).getByLabelText("Close"));

    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  it("is also behind Show on the legacy Developer page", async () => {
    const { clickRow, confirm, currencyIds } = renderTool("/settings/developer", false);

    await clickRow("developer-mock-accounts");
    await clickRow("settings-debug-mock-accounts-preset-empty");
    await confirm();

    expect(currencyIds()).toEqual(["ethereum"]);
  });
});

describe("Remove all accounts", () => {
  it("removes every account from Mock accounts of the Debug hub once confirmed", async () => {
    const { click, clickRow, currencyIds } = renderTool("/settings/debug/generators");

    await clickRow("settings-debug-remove-all-accounts");
    await click("settings-debug-remove-all-accounts-confirm-remove");

    expect(currencyIds()).toEqual([]);
  });
});
