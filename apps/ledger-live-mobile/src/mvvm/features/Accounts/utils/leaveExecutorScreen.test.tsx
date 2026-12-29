import React, { useEffect } from "react";
import { Button, Text } from "react-native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { useIsFocused, useNavigation, useNavigationState } from "@react-navigation/native";
import { render, screen } from "@tests/test-renderer";
import { NEW_ADD_ACCOUNT_FLOW } from "~/analytics/addAccountFlow";
import { NavigatorName, ScreenName } from "~/const";
import { getAddAccountsScreenOptions } from "../getAddAccountsScreenOptions";
import { closeExecutorScreen, leaveExecutorScreen } from "./leaveExecutorScreen";

const Base = createNativeStackNavigator();
const AddAccounts = createNativeStackNavigator();

type BaseRoute = Parameters<typeof getAddAccountsScreenOptions>[0];

let flowRoutes: { name: string }[] = [];
let baseRoutes: BaseRoute[] = [];

function Executor() {
  const navigation = useNavigation();
  return (
    <Button
      title="leave"
      onPress={() =>
        leaveExecutorScreen(navigation, {
          screen: ScreenName.AddAccountsSuccess,
          params: { addAccountFlow: NEW_ADD_ACCOUNT_FLOW } as never,
        })
      }
    />
  );
}

function Success() {
  const navigation = useNavigation();
  useEffect(() => {
    flowRoutes = navigation.getState()?.routes ?? [];
    baseRoutes = (navigation.getParent()?.getState().routes ?? []) as BaseRoute[];
  }, [navigation]);
  return null;
}

const AddAccountsNavigator = () => (
  <AddAccounts.Navigator>
    <AddAccounts.Screen name={ScreenName.AddAccountOnExecutor} component={Executor} />
    <AddAccounts.Screen name={ScreenName.AddAccountsSuccess} component={Success} />
  </AddAccounts.Navigator>
);

describe("leaveExecutorScreen", () => {
  it("replaces the flow with one that opens on the next screen, outside the transparent modal", async () => {
    const { user } = render(
      <Base.Navigator>
        <Base.Screen
          name={NavigatorName.AddAccounts}
          component={AddAccountsNavigator}
          initialParams={{ screen: ScreenName.AddAccountOnExecutor }}
          options={({ route }) => getAddAccountsScreenOptions(route)}
        />
      </Base.Navigator>,
    );

    await user.press(screen.getByText("leave"));

    expect(flowRoutes.map(route => route.name)).toEqual([ScreenName.AddAccountsSuccess]);
    expect(baseRoutes).toHaveLength(1);
    expect(getAddAccountsScreenOptions(baseRoutes[0])).toEqual({
      headerShown: false,
      animation: "none",
    });
  });
});

function MainScreen() {
  const navigation = useNavigation<{ navigate: (name: string, params?: object) => void }>();
  return (
    <>
      <Text testID="main-screen">Main</Text>
      <Button
        title="open-add-account"
        onPress={() =>
          navigation.navigate(NavigatorName.AddAccounts, {
            screen: ScreenName.AddAccountOnExecutor,
          })
        }
      />
    </>
  );
}

function ExecutorWithBlurClose() {
  const navigation = useNavigation<{
    goBack: () => void;
    isFocused: () => boolean;
    getState: () => { key?: string } | undefined;
    getParent: <T>() => T;
    navigate: (name: string) => void;
  }>();
  const isFocused = useIsFocused();

  useEffect(() => {
    if (!isFocused) closeExecutorScreen(navigation);
  }, [isFocused, navigation]);

  return (
    <>
      <Button title="cancel-executor" onPress={() => closeExecutorScreen(navigation)} />
      <Button title="open-my-wallet" onPress={() => navigation.navigate(NavigatorName.MyWallet)} />
    </>
  );
}

function MyWalletScreen() {
  const navigation = useNavigation();
  const routes = useNavigationState(state => state.routes);
  useEffect(() => {
    baseRoutes = routes as BaseRoute[];
  }, [routes]);
  return (
    <>
      <Text testID="my-wallet-screen">My Wallet</Text>
      <Button title="wallet-back" onPress={() => navigation.goBack()} />
    </>
  );
}

const BlurCloseAddAccountsNavigator = () => (
  <AddAccounts.Navigator>
    <AddAccounts.Screen name={ScreenName.AddAccountOnExecutor} component={ExecutorWithBlurClose} />
  </AddAccounts.Navigator>
);

describe("closeExecutorScreen", () => {
  beforeEach(() => {
    baseRoutes = [];
  });

  it("goes back when the executor screen is still focused", async () => {
    const { user } = render(
      <Base.Navigator>
        <Base.Screen name={NavigatorName.Main} component={MainScreen} />
        <Base.Screen
          name={NavigatorName.AddAccounts}
          component={BlurCloseAddAccountsNavigator}
          options={({ route }) => getAddAccountsScreenOptions(route)}
        />
      </Base.Navigator>,
    );

    await user.press(screen.getByText("open-add-account"));
    await user.press(screen.getByText("cancel-executor"));

    expect(screen.getByTestId("main-screen")).toBeVisible();
    expect(screen.queryByText("cancel-executor")).toBeNull();
  });

  it("removes the executor flow without popping a screen opened on top of it", async () => {
    const { user } = render(
      <Base.Navigator>
        <Base.Screen name={NavigatorName.Main} component={MainScreen} />
        <Base.Screen
          name={NavigatorName.AddAccounts}
          component={BlurCloseAddAccountsNavigator}
          options={({ route }) => getAddAccountsScreenOptions(route)}
        />
        <Base.Screen name={NavigatorName.MyWallet} component={MyWalletScreen} />
      </Base.Navigator>,
    );

    await user.press(screen.getByText("open-add-account"));
    await user.press(screen.getByText("open-my-wallet"));

    expect(await screen.findByTestId("my-wallet-screen")).toBeVisible();
    expect(baseRoutes.map(route => route.name)).toEqual([
      NavigatorName.Main,
      NavigatorName.MyWallet,
    ]);

    await user.press(screen.getByText("wallet-back"));

    expect(await screen.findByTestId("main-screen")).toBeVisible();
  });
});
