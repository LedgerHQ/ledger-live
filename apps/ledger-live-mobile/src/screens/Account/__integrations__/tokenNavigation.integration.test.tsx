import React from "react";
import { Text } from "react-native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { genAccount, genTokenAccount } from "@ledgerhq/ledger-wallet-framework/mocks/account";
import { usdcToken } from "@ledgerhq/live-common/modularDrawer/__mocks__/currencies.mock";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import type { Account } from "@ledgerhq/types-live";
import { render, screen } from "@tests/test-renderer";
import { http, HttpResponse, server } from "@tests/server";
import type { BaseNavigatorStackParamList } from "~/components/RootNavigator/types/BaseNavigator";
import type { StackNavigatorProps } from "~/components/RootNavigator/types/helpers";
import { BASE_NAVIGATOR_ID, ScreenName } from "~/const";
import type { State } from "~/reducers/types";
import AccountScreen from "..";

// Jest does not run the worklets Babel transform this hook needs.
jest.mock("react-native-reanimated", () => {
  const actual = jest.requireActual("react-native-reanimated");
  return {
    ...actual,
    __esModule: true,
    default: actual.default,
    useAnimatedScrollHandler: () => undefined,
  };
});

const ethAccount = genAccount("token-navigation-eth", {
  currency: getCryptoCurrencyById("ethereum"),
  operationsSize: 1,
  subAccountsCount: 0,
});
const usdcAccount = genTokenAccount(0, ethAccount, usdcToken);
const ethAccountWithToken: Account = { ...ethAccount, subAccounts: [usdcAccount] };
const usdcRow = `subAccount-row-name-${usdcToken.ticker}`;

const Stack = createNativeStackNavigator<BaseNavigatorStackParamList, typeof BASE_NAVIGATOR_ID>();

function AccountScreenWithParams(
  props: StackNavigatorProps<BaseNavigatorStackParamList, ScreenName.Account>,
) {
  const { accountId, parentId } = props.route.params;
  return (
    <>
      <Text testID={`route-${accountId}`}>{parentId ?? "no parent"}</Text>
      <AccountScreen {...props} />
    </>
  );
}

function renderAccountScreen(params: BaseNavigatorStackParamList[ScreenName.Account]) {
  return render(
    <Stack.Navigator id={BASE_NAVIGATOR_ID}>
      <Stack.Screen
        name={ScreenName.Account}
        component={AccountScreenWithParams}
        initialParams={params}
      />
    </Stack.Navigator>,
    {
      overrideInitialState: (state: State): State => ({
        ...state,
        accounts: { ...state.accounts, active: [ethAccountWithToken] },
      }),
    },
  );
}

describe("Account screen token navigation", () => {
  beforeEach(() => {
    server.use(
      http.get("*/v1/partners", () => HttpResponse.json([])),
      http.get("*/currencies/all", () => HttpResponse.json({ from: [], to: [] })),
      http.get("*/v1/coingecko/mapped-assets", () => HttpResponse.json([])),
    );
  });

  it("opens the pressed token with the main account as its parent", async () => {
    const { user } = renderAccountScreen({ accountId: ethAccountWithToken.id });

    await user.scrollTo(await screen.findByTestId("account-screen-scrollView"), {
      y: 500,
      contentSize: { height: 2000, width: 400 },
      layoutMeasurement: { height: 800, width: 400 },
    });
    await user.press(await screen.findByTestId(usdcRow));

    expect(await screen.findByTestId(`route-${usdcAccount.id}`)).toHaveTextContent(
      ethAccountWithToken.id,
    );
    expect(screen.getByTestId(`operations-history-${usdcAccount.id}`)).toBeOnTheScreen();
  });

  it("lists no token on a token account screen", async () => {
    renderAccountScreen({ accountId: usdcAccount.id, parentId: ethAccountWithToken.id });

    expect(await screen.findByTestId(`operations-history-${usdcAccount.id}`)).toBeOnTheScreen();
    expect(screen.queryByTestId(usdcRow)).toBeNull();
  });
});
