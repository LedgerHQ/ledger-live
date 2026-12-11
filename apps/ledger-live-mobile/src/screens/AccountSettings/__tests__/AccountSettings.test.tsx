import { render } from "@tests/test-renderer";
import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { genAccount } from "@ledgerhq/live-common/mock/account";
import AccountSettings, { type NavigationProps } from "../index";
import { NavigatorName, ScreenName } from "~/const";

const bitcoinAccount = {
  ...genAccount("AccSettings1", { currency: getCryptoCurrencyById("bitcoin") }),
  index: 0,
};
const baseAccount = {
  ...genAccount("AccSettings2", { currency: getCryptoCurrencyById("base") }),
  index: 0,
};

const navigation = { navigate: jest.fn(), replace: jest.fn() };

const Stack = createNativeStackNavigator();

function renderAccountSettings(
  account: typeof bitcoinAccount,
  hasOtherAccountsForThisCrypto: boolean,
) {
  const route = {
    key: "AccountSettingsMain",
    name: ScreenName.AccountSettingsMain,
    params: { accountId: account.id, hasOtherAccountsForThisCrypto },
  };

  return render(
    <Stack.Navigator>
      <Stack.Screen name={ScreenName.AccountSettingsMain}>
        {() => (
          <AccountSettings
            navigation={navigation as unknown as NavigationProps["navigation"]}
            route={route as unknown as NavigationProps["route"]}
          />
        )}
      </Stack.Screen>
    </Stack.Navigator>,
    {
      overrideInitialState: state => ({ ...state, accounts: { active: [account] } }),
    },
  );
}

async function deleteAccount(
  account: typeof bitcoinAccount,
  hasOtherAccountsForThisCrypto: boolean,
) {
  const { getByTestId, user } = renderAccountSettings(account, hasOtherAccountsForThisCrypto);
  await user.press(getByTestId("account-settings-delete-row"));
  await user.press(getByTestId("delete-account-confirmation-button"));
}

describe("AccountSettings delete account", () => {
  beforeEach(() => jest.clearAllMocks());

  it("opens the asset detail when the user has other accounts for that crypto", async () => {
    await deleteAccount(bitcoinAccount, true);

    expect(navigation.navigate).toHaveBeenCalledWith(NavigatorName.AssetDetail, {
      screen: ScreenName.AssetDetail,
      params: {
        currencyId: "bitcoin",
        source: "account_settings",
        marketState: { id: "bitcoin", ledgerIds: ["bitcoin"] },
      },
    });
  });

  it("hints the ledger id so a currency grouped under another asset still resolves", async () => {
    await deleteAccount(baseAccount, true);

    expect(navigation.navigate).toHaveBeenCalledWith(NavigatorName.AssetDetail, {
      screen: ScreenName.AssetDetail,
      params: {
        currencyId: "base",
        source: "account_settings",
        marketState: { id: "base", ledgerIds: ["base"] },
      },
    });
  });

  it("goes back to the base navigator when it was the last account of that crypto", async () => {
    await deleteAccount(bitcoinAccount, false);

    expect(navigation.replace).toHaveBeenCalledWith(NavigatorName.Base);
    expect(navigation.navigate).not.toHaveBeenCalled();
  });
});
