import React, { useEffect } from "react";
import { Button } from "react-native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { useNavigation } from "@react-navigation/native";
import { render, screen } from "@tests/test-renderer";
import { NEW_ADD_ACCOUNT_FLOW } from "~/analytics/addAccountFlow";
import { NavigatorName, ScreenName } from "~/const";
import { getAddAccountsScreenOptions } from "../getAddAccountsScreenOptions";
import { leaveExecutorScreen } from "./leaveExecutorScreen";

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
