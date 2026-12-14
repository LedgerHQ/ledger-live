import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { genAccount } from "@ledgerhq/ledger-wallet-framework/mocks/account";
import { NavigatorName, ScreenName } from "~/const";
import { handleAccountDeeplink } from "../handleAccountDeeplink";

const bitcoin = getCryptoCurrencyById("bitcoin");
const ethereum = getCryptoCurrencyById("ethereum");

const bitcoinAccount = genAccount("account-deeplink-btc", { currency: bitcoin });
const ethereumAccount = genAccount("account-deeplink-eth", { currency: ethereum });

const cryptoAddressesState = {
  routes: [
    {
      name: NavigatorName.Base,
      state: {
        index: 1,
        routes: [
          { name: NavigatorName.Main },
          {
            name: NavigatorName.Accounts,
            state: {
              routes: [
                {
                  name: ScreenName.CryptoAddresses,
                  params: { sourceScreenName: ScreenName.Accounts },
                },
              ],
            },
          },
        ],
      },
    },
  ],
};

function screenRoute(result: ReturnType<typeof handleAccountDeeplink>) {
  return result?.routes[0].state?.routes[1]?.state?.routes[0];
}

const onboarded = { hasCompletedOnboarding: true, isReadOnly: false };

describe("handleAccountDeeplink", () => {
  it("ignores the link before onboarding is completed", () => {
    const result = handleAccountDeeplink({
      currency: "ethereum",
      address: ethereumAccount.freshAddress,
      accounts: [ethereumAccount],
      hasCompletedOnboarding: false,
      isReadOnly: false,
    });

    expect(result).toBeUndefined();
  });

  it("opens the crypto addresses screen when the link has no currency", () => {
    const result = handleAccountDeeplink({
      currency: null,
      address: null,
      accounts: [bitcoinAccount],
      ...onboarded,
    });

    expect(result).toEqual(cryptoAddressesState);
  });

  it("opens the assets screen when a read-only user has no accounts", () => {
    const result = handleAccountDeeplink({
      currency: null,
      address: null,
      accounts: [],
      hasCompletedOnboarding: true,
      isReadOnly: true,
    });

    expect(screenRoute(result)).toEqual({ name: ScreenName.Assets });
  });

  it("opens the crypto addresses screen when the currency is unknown", () => {
    const result = handleAccountDeeplink({
      currency: "not-a-currency",
      address: bitcoinAccount.freshAddress,
      accounts: [bitcoinAccount],
      ...onboarded,
    });

    expect(result).toEqual(cryptoAddressesState);
  });

  it("opens the account when the address matches that currency", () => {
    const result = handleAccountDeeplink({
      currency: "ethereum",
      address: ethereumAccount.freshAddress.toUpperCase(),
      accounts: [bitcoinAccount, ethereumAccount],
      ...onboarded,
    });

    expect(screenRoute(result)).toEqual({
      name: ScreenName.Account,
      params: { accountId: ethereumAccount.id },
    });
  });

  it("opens the asset detail when the address does not match an account", () => {
    const result = handleAccountDeeplink({
      currency: "bitcoin",
      address: "bc1q-not-this-wallet",
      accounts: [bitcoinAccount],
      ...onboarded,
    });

    expect(result?.routes[0].state?.routes).toEqual([
      { name: NavigatorName.Main },
      {
        name: NavigatorName.AssetDetail,
        state: {
          routes: [
            {
              name: ScreenName.AssetDetail,
              params: {
                currencyId: "bitcoin",
                source: "deeplink_account",
                marketState: { id: "bitcoin", ledgerIds: ["bitcoin"] },
              },
            },
          ],
        },
      },
    ]);
  });

  it("hints the ledger id so a currency grouped under another asset still resolves", () => {
    const result = handleAccountDeeplink({
      currency: "base",
      address: null,
      accounts: [],
      ...onboarded,
    });

    expect(screenRoute(result)?.params).toEqual({
      currencyId: "base",
      source: "deeplink_account",
      marketState: { id: "base", ledgerIds: ["base"] },
    });
  });

  it("opens the asset detail when only the currency is provided", () => {
    const result = handleAccountDeeplink({
      currency: "BTC",
      address: null,
      accounts: [bitcoinAccount],
      ...onboarded,
    });

    expect(result?.routes[0].state?.routes).toEqual([
      { name: NavigatorName.Main },
      {
        name: NavigatorName.AssetDetail,
        state: {
          routes: [
            {
              name: ScreenName.AssetDetail,
              params: {
                currencyId: "bitcoin",
                source: "deeplink_account",
                marketState: { id: "bitcoin", ledgerIds: ["bitcoin"] },
              },
            },
          ],
        },
      },
    ]);
  });

  it("places Main behind the destination so back returns to the portfolio", () => {
    const result = handleAccountDeeplink({
      currency: null,
      address: null,
      accounts: [],
      ...onboarded,
    });

    const baseState = result?.routes[0].state;
    expect(baseState?.index).toBe(1);
    expect(baseState?.routes[0]).toEqual({ name: NavigatorName.Main });
  });
});
