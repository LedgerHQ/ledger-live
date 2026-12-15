import { genAccount } from "@ledgerhq/ledger-wallet-framework/mocks/account";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import type { Account } from "@ledgerhq/types-live";
import { act, renderHook } from "@tests/test-renderer";
import { updateCurrencySettings } from "~/actions/settings";
import { currencySettingsDefaults } from "~/helpers/CurrencySettingsDefaults";
import { confirmationsNbForCurrencySelector, currencySettingsSelector } from "~/reducers/settings";
import type { State } from "~/reducers/types";
import { useCryptoAssetsSettings } from "./useCryptoAssetsSettings";

const BITCOIN = getCryptoCurrencyById("bitcoin");
const STELLAR = getCryptoCurrencyById("stellar");
const BITCOIN_ACCOUNT = genAccount("btc-1", { currency: BITCOIN });
const STELLAR_ACCOUNT = genAccount("xlm-1", { currency: STELLAR });

const withAccounts =
  (accounts: Account[]) =>
  (state: State): State => ({ ...state, accounts: { ...state.accounts, active: accounts } });

const renderCryptoAssets = (accounts: Account[] = [BITCOIN_ACCOUNT, STELLAR_ACCOUNT]) =>
  renderHook(() => useCryptoAssetsSettings(), { overrideInitialState: withAccounts(accounts) });

const bitcoinSettings = (state: State) =>
  currencySettingsSelector(state.settingsAssetManagement, { currency: BITCOIN });

describe("useCryptoAssetsSettings", () => {
  it("lists only the assets of the accounts that have a confirmations setting", () => {
    const { result } = renderCryptoAssets();

    expect(result.current.assets.map(({ id }) => id)).toEqual(["bitcoin"]);
  });

  it("has no asset without account", () => {
    const { result } = renderCryptoAssets([]);

    expect(result.current.assets).toEqual([]);
  });

  it("gives the default settings and the limits of the asset", () => {
    const { result } = renderCryptoAssets();
    const { confirmationsNb } = currencySettingsDefaults(BITCOIN);

    expect(result.current.assets[0]).toEqual({
      id: "bitcoin",
      name: "Bitcoin",
      ticker: "BTC",
      confirmations: {
        value: confirmationsNb?.def,
        min: confirmationsNb?.min,
        max: confirmationsNb?.max,
      },
      units: BITCOIN.units.map(({ magnitude, code }) => ({ id: String(magnitude), code })),
      unitId: String(BITCOIN.units[0].magnitude),
    });
  });

  it("shows the settings saved elsewhere in the app", () => {
    const { result, store } = renderCryptoAssets();

    act(() => {
      store.dispatch(
        updateCurrencySettings({
          ticker: "BTC",
          patch: { confirmationsNb: 4, unit: BITCOIN.units[1] },
        }),
      );
    });

    expect(result.current.assets[0].confirmations?.value).toBe(4);
    expect(result.current.assets[0].unitId).toBe(String(BITCOIN.units[1].magnitude));
  });

  it("keeps the confirmations the sync reads when the unit changes first", () => {
    const { result, store } = renderCryptoAssets();
    const { confirmationsNb } = currencySettingsDefaults(BITCOIN);

    act(() => {
      result.current.setUnit("bitcoin", String(BITCOIN.units[1].magnitude));
    });

    expect(confirmationsNbForCurrencySelector(store.getState(), { currency: BITCOIN })).toBe(
      confirmationsNb?.def,
    );
  });

  it("keeps a confirmations change made just before the unit change", () => {
    const { result, store } = renderCryptoAssets();
    const otherUnit = BITCOIN.units[1];

    act(() => {
      result.current.setConfirmations("bitcoin", 5);
      result.current.setUnit("bitcoin", String(otherUnit.magnitude));
    });

    expect(bitcoinSettings(store.getState())).toMatchObject({
      confirmationsNb: 5,
      unit: otherUnit,
    });
  });

  it("saves the confirmations and the unit of an asset under its ticker", () => {
    const { result, store } = renderCryptoAssets();
    const otherUnit = BITCOIN.units[1];

    act(() => {
      result.current.setConfirmations("bitcoin", 5);
    });
    act(() => {
      result.current.setUnit("bitcoin", String(otherUnit.magnitude));
    });

    expect(bitcoinSettings(store.getState())).toEqual({ confirmationsNb: 5, unit: otherUnit });
  });

  it("ignores an unknown asset or unit", () => {
    const { result, store } = renderCryptoAssets();
    const before = store.getState().settingsAssetManagement.currenciesSettings;

    act(() => {
      result.current.setConfirmations("unknown", 5);
      result.current.setUnit("bitcoin", "42");
    });

    expect(store.getState().settingsAssetManagement.currenciesSettings).toBe(before);
  });
});
