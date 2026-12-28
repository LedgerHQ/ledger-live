import {
  setFilterTokenOperationsZeroAmount,
  setHideEmptyTokenAccounts,
} from "@domain/entity-settings-asset-management";
import React from "react";
import { Route, Routes } from "react-router";
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
  withFlagOverrides,
} from "tests/testSetup";
import { genAccount } from "@ledgerhq/ledger-wallet-framework/mocks/account";
import { CryptoCurrencyIdSchema, getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { type TokenCurrency, TokenCurrencyIdSchema } from "@domain/entity-currency-token";
import { track, trackPage } from "@shared/analytics";
import { SettingsRoute } from "LLD/features/Settings";
import { blacklistToken, setCurrencySettings } from "~/renderer/actions/settings";
import {
  blacklistedTokenIdsSelector,
  currencySettingsLocaleSelector,
  filterTokenOperationsZeroAmountSelector,
  hideEmptyTokenAccountsSelector,
} from "~/renderer/reducers/settings";

const mockSync = jest.fn();
const mockFindTokenById = jest.fn();
const mockSetEnvOnAllThreads = jest.fn();

jest.mock("~/renderer/linking", () => ({ openURL: jest.fn() }));

jest.mock("~/helpers/env", () => {
  const actual = jest.requireActual<typeof import("~/helpers/env")>("~/helpers/env");
  return {
    ...actual,
    setEnvOnAllThreads: (name: string, value: unknown) => {
      mockSetEnvOnAllThreads(name, value);
      return actual.setEnvOnAllThreads(name, value);
    },
  };
});

jest.mock("@ledgerhq/live-common/bridge/react/index", () => ({
  ...jest.requireActual("@ledgerhq/live-common/bridge/react/index"),
  useBridgeSync: () => mockSync,
}));

jest.mock("@ledgerhq/ledger-wallet-framework/cryptoAssetsStore", () => ({
  ...jest.requireActual("@ledgerhq/ledger-wallet-framework/cryptoAssetsStore"),
  getCryptoAssetsStore: () => ({ findTokenById: mockFindTokenById }),
}));

const USDT: TokenCurrency = {
  id: TokenCurrencyIdSchema.parse("ethereum/erc20/usd_tether__erc20_"),
  type: "TokenCurrency",
  name: "Tether USD",
  ticker: "USDT",
  contractAddress: "0xdac17f958d2ee523a2206206994597c13d831ec7",
  parentCurrencyId: CryptoCurrencyIdSchema.parse("ethereum"),
  tokenType: "erc20",
  units: [{ name: "USDT", code: "USDT", magnitude: 6 }],
};

const ASSET_MANAGEMENT_PAGE = "Page Settings Asset Management";

const LEGACY_STATE_EVENTS = [
  "hideEmptyTokenAccountsEnabled",
  "hideEmptyTokenAccountsDisabled",
  "filterTokenOperationsZeroAmountEnabled",
  "filterTokenOperationsZeroAmountDisabled",
  "BlacklistedTokens dropdown",
];

const SYNC_AFTER_SHOWING_TOKENS = {
  type: "SYNC_ALL_ACCOUNTS",
  priority: 5,
  reason: "tokens-ignore-list-change",
};

const BITCOIN = getCryptoCurrencyById("bitcoin");
const STELLAR = getCryptoCurrencyById("stellar");
const BITCOIN_ACCOUNT = genAccount("btc-1", { currency: BITCOIN });
const STELLAR_ACCOUNT = genAccount("xlm-1", { currency: STELLAR });

function renderAssetManagement(
  isFlagEnabled = true,
  initialRoute = "/settings/assetManagement",
  accounts = [BITCOIN_ACCOUNT, STELLAR_ACCOUNT],
) {
  return render(
    <Routes>
      <Route
        path="/settings/*"
        element={<SettingsRoute legacySettings={<span>Legacy settings</span>} />}
      />
    </Routes>,
    {
      initialRoute,
      initialState: {
        ...withFlagOverrides({ newSettings: { enabled: isFlagEnabled } }),
        accounts,
      },
    },
  );
}

async function openHiddenTokensWithUsdt() {
  const rendered = renderAssetManagement();
  act(() => {
    rendered.store.dispatch(blacklistToken(USDT.id));
  });
  await rendered.user.click(screen.getByRole("button", { name: "Manage" }));
  const dialog = await screen.findByTestId("settings-asset-management-hidden-tokens");
  await within(dialog).findByText("Tether USD");
  return { ...rendered, dialog };
}

const bitcoinSettings = (state: Parameters<typeof currencySettingsLocaleSelector>[0]) =>
  currencySettingsLocaleSelector(state, BITCOIN);

describe("Settings Asset management section", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockFindTokenById.mockImplementation(async (id: string) => (id === USDT.id ? USDT : undefined));
  });

  it("keeps the legacy Settings when the flag is off", () => {
    renderAssetManagement(false);

    expect(screen.getByText("Legacy settings")).toBeVisible();
    expect(screen.queryByTestId("settings-asset-management")).not.toBeInTheDocument();
  });

  it("shows the three rows of the section", () => {
    renderAssetManagement();

    expect(screen.getByTestId("settings-asset-management")).toBeVisible();
    expect(screen.getByText("Hide empty accounts")).toBeVisible();
    expect(screen.getByText("Hide transactions if value is 0")).toBeVisible();
    expect(screen.getByText("Hidden assets")).toBeVisible();
    expect(screen.getByRole("button", { name: "Manage" })).toBeVisible();
  });

  it("tracks the Asset Management page", () => {
    renderAssetManagement();

    expect(trackPage).toHaveBeenCalledWith(
      expect.objectContaining({ category: "Settings", name: "Asset Management" }),
      expect.anything(),
    );
  });

  it("sends the tracking plan events of the toggles and the Manage button", async () => {
    const { user, store } = renderAssetManagement();
    const isFiltered = filterTokenOperationsZeroAmountSelector(store.getState());

    await user.click(screen.getByTestId("setting-hideEmptyTokenAccounts-toggle"));
    await user.click(screen.getByTestId("setting-filterTokenOperationsZeroAmount-toggle"));
    await user.click(screen.getByRole("button", { name: "Manage" }));

    expect(track).toHaveBeenCalledWith(
      "toggle_clicked",
      { toggle: "hide empty token accounts", enabled: true, page: ASSET_MANAGEMENT_PAGE },
      { mandatory: false },
    );
    expect(track).toHaveBeenCalledWith(
      "toggle_clicked",
      {
        toggle: "hide zero value token transactions",
        enabled: !isFiltered,
        page: ASSET_MANAGEMENT_PAGE,
      },
      { mandatory: false },
    );
    expect(track).toHaveBeenCalledWith("button_clicked", {
      button: "manage hidden tokens",
      page: ASSET_MANAGEMENT_PAGE,
    });
  });

  it("no longer sends the state events of the legacy Accounts screen", async () => {
    const { user } = renderAssetManagement();

    await user.click(screen.getByTestId("setting-hideEmptyTokenAccounts-toggle"));
    await user.click(screen.getByRole("button", { name: "Manage" }));

    const sentEvents = jest.mocked(track).mock.calls.map(([event]) => event);
    expect(sentEvents.filter(event => LEGACY_STATE_EVENTS.includes(event))).toEqual([]);
  });

  it("hides the empty token accounts in the app store and on every thread", async () => {
    const { user, store } = renderAssetManagement();
    expect(hideEmptyTokenAccountsSelector(store.getState())).toBe(false);

    await user.click(screen.getByTestId("setting-hideEmptyTokenAccounts-toggle"));

    expect(hideEmptyTokenAccountsSelector(store.getState())).toBe(true);
    expect(mockSetEnvOnAllThreads).toHaveBeenCalledWith("HIDE_EMPTY_TOKEN_ACCOUNTS", true);
  });

  it("changes the token transactions filter in the app store and on every thread", async () => {
    const { user, store } = renderAssetManagement();
    const isFiltered = filterTokenOperationsZeroAmountSelector(store.getState());

    await user.click(screen.getByTestId("setting-filterTokenOperationsZeroAmount-toggle"));

    expect(filterTokenOperationsZeroAmountSelector(store.getState())).toBe(!isFiltered);
    expect(mockSetEnvOnAllThreads).toHaveBeenCalledWith(
      "FILTER_ZERO_AMOUNT_ERC20_EVENTS",
      !isFiltered,
    );
  });

  it("shows a change made elsewhere in the app", () => {
    const { store } = renderAssetManagement();

    act(() => {
      store.dispatch(setHideEmptyTokenAccounts(true));
      store.dispatch(setFilterTokenOperationsZeroAmount(false));
    });

    expect(screen.getByTestId("setting-hideEmptyTokenAccounts-toggle")).toBeChecked();
    expect(screen.getByTestId("setting-filterTokenOperationsZeroAmount-toggle")).not.toBeChecked();
  });

  it("lists the hidden assets without network headers and shows one again", async () => {
    const { user, store } = renderAssetManagement();
    act(() => {
      store.dispatch(blacklistToken(USDT.id));
    });

    await user.click(screen.getByRole("button", { name: "Manage" }));
    const dialog = await screen.findByTestId("settings-asset-management-hidden-tokens");

    expect(await within(dialog).findByText("Tether USD")).toBeVisible();
    expect(within(dialog).queryByText("Ethereum")).not.toBeInTheDocument();

    await user.click(within(dialog).getByRole("button", { name: "Show Tether USD" }));

    expect(blacklistedTokenIdsSelector(store.getState())).not.toContain(USDT.id);
    await waitFor(() => {
      expect(within(dialog).getByText("You have no hidden assets.")).toBeVisible();
    });
  });

  it("resyncs the accounts once when the list closes after a token is shown again", async () => {
    const { user, dialog, unmount } = await openHiddenTokensWithUsdt();

    await user.click(within(dialog).getByRole("button", { name: "Show Tether USD" }));
    expect(mockSync).not.toHaveBeenCalled();
    await user.click(within(dialog).getByRole("button", { name: "Close" }));

    expect(mockSync).toHaveBeenCalledTimes(1);
    expect(mockSync).toHaveBeenCalledWith(SYNC_AFTER_SHOWING_TOKENS);

    unmount();
    expect(mockSync).toHaveBeenCalledTimes(1);
  });

  it("does not resync when the list closes with no token shown again", async () => {
    const { user, dialog } = await openHiddenTokensWithUsdt();

    await user.click(within(dialog).getByRole("button", { name: "Close" }));

    expect(mockSync).not.toHaveBeenCalled();
  });

  it("resyncs the accounts when Settings close with the list still open", async () => {
    const { user, dialog, unmount } = await openHiddenTokensWithUsdt();

    await user.click(within(dialog).getByRole("button", { name: "Show Tether USD" }));
    unmount();

    expect(mockSync).toHaveBeenCalledTimes(1);
    expect(mockSync).toHaveBeenCalledWith(SYNC_AFTER_SHOWING_TOKENS);
  });

  it.each([
    ["the flag is off", false, "/settings/assetManagement"],
    ["another section is shown", true, "/settings/general"],
  ])("looks up no hidden token when %s", async (_, isFlagEnabled, route) => {
    const { store } = renderAssetManagement(isFlagEnabled, route);

    act(() => {
      store.dispatch(blacklistToken(USDT.id));
    });
    await act(async () => {});

    expect(mockFindTokenById).not.toHaveBeenCalled();
  });

  describe("asset settings", () => {
    async function openAssetSettings(
      user: ReturnType<typeof renderAssetManagement>["user"],
      assetId: string,
    ) {
      await user.click(screen.getByTestId("setting-cryptoAssets"));
      const dialog = await screen.findByTestId("settings-asset-management-asset-settings");
      await user.click(await within(dialog).findByTestId(`asset-settings-${assetId}`));
      return dialog;
    }

    it("hides the asset settings row without account", () => {
      renderAssetManagement(true, "/settings/assetManagement", []);

      expect(screen.queryByTestId("setting-cryptoAssets")).not.toBeInTheDocument();
    });

    it("saves the confirmations and the unit of the picked asset in the app store", async () => {
      const { user, store } = renderAssetManagement();
      const { confirmationsNb } = bitcoinSettings(store.getState().settingsAssetManagement);
      const otherUnit = BITCOIN.units[1];

      const dialog = await openAssetSettings(user, BITCOIN.id);
      const confirmations = within(dialog).getByLabelText("Number of confirmation");
      await user.clear(confirmations);
      await user.type(confirmations, String(confirmationsNb + 1));
      expect(within(dialog).getByRole("combobox", { name: "Unit" })).toHaveTextContent("BTC");
      await user.click(within(dialog).getByRole("combobox", { name: "Unit" }));
      fireEvent.click(await screen.findByRole("option", { name: otherUnit.code }));
      expect(within(dialog).getByRole("combobox", { name: "Unit" })).toHaveTextContent(
        otherUnit.code,
      );
      expect(within(dialog).getByRole("combobox", { name: "Unit" })).toHaveTextContent(
        otherUnit.code,
      );
      await user.click(within(dialog).getByRole("button", { name: "Confirm" }));

      expect(bitcoinSettings(store.getState().settingsAssetManagement)).toEqual({
        confirmationsNb: confirmationsNb + 1,
        unit: otherUnit,
      });
      expect(track).toHaveBeenCalledWith("setting_changed", {
        setting: "number of confirmations",
        value: String(confirmationsNb + 1),
        previousValue: String(confirmationsNb),
        page: ASSET_MANAGEMENT_PAGE,
      });
    });

    it("hides the confirmations of an asset without confirmations", async () => {
      const { user } = renderAssetManagement();

      const dialog = await openAssetSettings(user, STELLAR.id);

      expect(within(dialog).queryByLabelText("Number of confirmation")).not.toBeInTheDocument();
      expect(within(dialog).getByRole("combobox", { name: "Unit" })).toBeVisible();
    });

    it("shows the confirmations saved elsewhere in the app when the asset is opened", async () => {
      const { user, store } = renderAssetManagement();
      act(() => {
        store.dispatch(
          setCurrencySettings({
            key: BITCOIN.ticker,
            value: { confirmationsNb: 5, unit: BITCOIN.units[0] },
          }),
        );
      });

      const dialog = await openAssetSettings(user, BITCOIN.id);

      expect(within(dialog).getByLabelText("Number of confirmation")).toHaveValue("5");
    });
  });
});
