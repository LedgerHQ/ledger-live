import React from "react";
import { genAccount } from "@ledgerhq/ledger-wallet-framework/mocks/account";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import type { Account } from "@ledgerhq/types-live";
import { setCryptoAssetsStore } from "@ledgerhq/ledger-wallet-framework/cryptoAssetsStore";
import { buildCryptoAssetsStore } from "@features/platform-currencies";
import { http, HttpResponse, server } from "@tests/server";
import { act, fireEvent, render, screen, withFlagOverrides } from "@tests/test-renderer";
import {
  blacklistToken,
  setHideEmptyTokenAccounts,
  updateCurrencySettings,
} from "~/actions/settings";
import SettingsNavigator from "~/components/RootNavigator/SettingsNavigator";
import { currencySettingsDefaults } from "~/helpers/CurrencySettingsDefaults";
import {
  blacklistedTokenIdsSelector,
  currencySettingsSelector,
  filterTokenOperationsZeroAmountEnabledSelector,
  hideEmptyTokenAccountsEnabledSelector,
} from "~/reducers/settings";
import type { State } from "~/reducers/types";

jest.mock("@react-native-firebase/app", () => ({
  getApp: () => ({ options: { projectId: "ledger-live-staging" } }),
}));

const USDT_ID = "ethereum/erc20/usd_tether__erc20_";

/** CAL's answer for USDT: the hidden token resolves through the app's real asset store. */
const serveUsdtFromCal = () =>
  server.use(
    http.get("*/v1/tokens", ({ request }) =>
      HttpResponse.json(
        new URL(request.url).searchParams.get("id") === USDT_ID
          ? [
              {
                id: USDT_ID,
                contract_address: "0xdAC17F958D2ee523a2206206994597C13D831ec7",
                standard: "erc20",
                decimals: 6,
                delisted: false,
                name: "Tether USD",
                ticker: "USDT",
                units: [{ name: "Tether USD", code: "USDT", magnitude: 6 }],
              },
            ]
          : [],
      ),
    ),
  );

/** The stub `__tests__/jest-setup.js` installs, put back after each test. */
const STUB_CRYPTO_ASSETS_STORE = {
  findTokenById: () => Promise.resolve(undefined),
  findTokenByAddressInCurrency: () => Promise.resolve(undefined),
  getTokensSyncHash: () => Promise.resolve(""),
};

const BITCOIN = getCryptoCurrencyById("bitcoin");
const BITCOIN_ACCOUNT = genAccount("btc-1", { currency: BITCOIN });

const bitcoinSettings = (state: State) =>
  currencySettingsSelector(state.settingsAssetManagement, { currency: BITCOIN });

const HIDE_EMPTY_TOGGLE = "setting-hideEmptyTokenAccounts-toggle";
const FILTER_ZERO_TOGGLE = "setting-filterTokenOperationsZeroAmount-toggle";

async function openAssetManagement(accounts: Account[] = []) {
  const view = render(<SettingsNavigator />, {
    overrideInitialState: withFlagOverrides({ newSettings: { enabled: true } }, state => ({
      ...state,
      accounts: { ...state.accounts, active: accounts },
      appLock: { ...state.appLock, isHydrated: true },
    })),
  });
  setCryptoAssetsStore(buildCryptoAssetsStore({ dispatch: view.store.dispatch }));
  await view.user.press(await screen.findByTestId("settings-home-assetManagement"));
  expect(await screen.findByTestId("settings-asset-management")).toBeVisible();
  return view;
}

// The Lumen switch changes value rather than being pressed.
const turn = async (testID: string, value: boolean) => {
  const toggle = await screen.findByTestId(testID);

  await act(async () => {
    fireEvent(toggle, "checkedChange", value);
  });
};

beforeEach(() => {
  serveUsdtFromCal();
});

afterEach(() => {
  setCryptoAssetsStore(STUB_CRYPTO_ASSETS_STORE);
});

describe("Settings Asset management section (mobile)", () => {
  it("shows the two toggles and the hidden assets", async () => {
    await openAssetManagement();

    expect(screen.getByText("Hide empty accounts")).toBeVisible();
    expect(screen.getByText("Hide transactions if value is 0")).toBeVisible();
    expect(screen.getByText("Hidden assets")).toBeVisible();
    expect(screen.getByText("Manage")).toBeVisible();
  });

  it("stores each toggle in the app store, where the legacy screen reads it", async () => {
    const { store } = await openAssetManagement();
    const isFiltered = filterTokenOperationsZeroAmountEnabledSelector(store.getState());

    await turn(HIDE_EMPTY_TOGGLE, true);
    await turn(FILTER_ZERO_TOGGLE, !isFiltered);

    expect(hideEmptyTokenAccountsEnabledSelector(store.getState())).toBe(true);
    expect(filterTokenOperationsZeroAmountEnabledSelector(store.getState())).toBe(!isFiltered);
  });

  it("shows a change made elsewhere in the app", async () => {
    const { store } = await openAssetManagement();

    act(() => {
      store.dispatch(setHideEmptyTokenAccounts(true));
    });

    expect(screen.getByTestId(HIDE_EMPTY_TOGGLE)).toBeChecked();
  });

  it("lists the hidden assets and shows one again", async () => {
    const { user, store } = await openAssetManagement();
    act(() => {
      store.dispatch(blacklistToken(USDT_ID));
    });

    await user.press(screen.getByText("Manage"));

    expect(await screen.findByTestId("settings-hidden-assets-screen")).toBeVisible();
    expect(await screen.findByText("Tether USD")).toBeVisible();

    await user.press(screen.getByLabelText("Show Tether USD"));

    expect(blacklistedTokenIdsSelector(store.getState())).not.toContain(USDT_ID);
    expect(await screen.findByText("You have no hidden assets.")).toBeVisible();
  });

  describe("asset settings", () => {
    const openAssetSettings = async (user: ReturnType<typeof render>["user"]) => {
      await user.press(await screen.findByTestId("setting-cryptoAssets"));
      await user.press(await screen.findByTestId("asset-settings-bitcoin"));
      expect(await screen.findByTestId("asset-settings-confirmations-input")).toBeVisible();
    };

    it("hides the asset settings row without account", async () => {
      await openAssetManagement();

      expect(screen.queryByTestId("setting-cryptoAssets")).toBeNull();
    });

    it("saves the confirmations and the unit of the picked asset in the app store", async () => {
      const { user, store } = await openAssetManagement([BITCOIN_ACCOUNT]);
      const confirmationsNb = currencySettingsDefaults(BITCOIN).confirmationsNb?.def ?? 0;
      const otherUnit = BITCOIN.units[1];

      await openAssetSettings(user);
      fireEvent.changeText(
        screen.getByTestId("asset-settings-confirmations-input"),
        String(confirmationsNb + 1),
      );
      await user.press(screen.getByTestId("asset-settings-unit-trigger"));
      await user.press(await screen.findByText(otherUnit.code));
      await user.press(screen.getByText("Confirm"));

      expect(bitcoinSettings(store.getState())).toEqual({
        confirmationsNb: confirmationsNb + 1,
        unit: otherUnit,
      });
    });

    it("shows the confirmations saved elsewhere in the app when the asset is opened", async () => {
      const { user, store } = await openAssetManagement([BITCOIN_ACCOUNT]);
      act(() => {
        store.dispatch(updateCurrencySettings({ ticker: "BTC", patch: { confirmationsNb: 5 } }));
      });

      await openAssetSettings(user);

      expect(screen.getByTestId("asset-settings-confirmations-input")).toHaveDisplayValue("5");
    });
  });
});
