import React, { useEffect } from "react";
import { Text } from "react-native";
import {
  StackActions,
  useNavigation,
  type InitialState,
  type NavigationProp,
  type ParamListBase,
} from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { act, render, withFlagOverrides } from "@tests/test-renderer";
import { NavigatorName, ScreenName } from "~/const";
import { useGeneralSettingsRoute } from "./useGeneralSettingsRoute";

type Handles = {
  closeLedgerSync?: () => void;
  goBackFromGeneral?: () => void;
  rootNavigation?: NavigationProp<ParamListBase>;
};

let handles: Handles = {};

const RootStack = createNativeStackNavigator();
const SettingsStack = createNativeStackNavigator();
const LedgerSyncStack = createNativeStackNavigator();

function SettingsHome() {
  return <Text>Settings home</Text>;
}

function LegacyGeneral() {
  const navigation = useNavigation();
  useEffect(() => {
    handles.goBackFromGeneral = () => navigation.goBack();
  }, [navigation]);
  return <Text>General</Text>;
}

function DeletionSuccess() {
  const navigation = useNavigation();
  const getGeneralSettingsRoute = useGeneralSettingsRoute();
  useEffect(() => {
    handles.rootNavigation = navigation.getParent();
    handles.closeLedgerSync = () =>
      navigation.dispatch(
        StackActions.popTo(
          NavigatorName.Settings,
          getGeneralSettingsRoute(navigation.getParent()?.getState()),
        ),
      );
  }, [navigation, getGeneralSettingsRoute]);
  return <Text>Ledger Sync deleted</Text>;
}

function SettingsNavigator() {
  return (
    <SettingsStack.Navigator>
      <SettingsStack.Screen name={ScreenName.SettingsScreen} component={SettingsHome} />
      <SettingsStack.Screen name={ScreenName.GeneralSettings} component={LegacyGeneral} />
    </SettingsStack.Navigator>
  );
}

function LedgerSyncNavigator() {
  return (
    <LedgerSyncStack.Navigator>
      <LedgerSyncStack.Screen
        name={ScreenName.WalletSyncManageInstancesSuccess}
        component={DeletionSuccess}
      />
    </LedgerSyncStack.Navigator>
  );
}

function Navigators() {
  return (
    <RootStack.Navigator screenOptions={{ headerShown: false }}>
      <RootStack.Screen name={NavigatorName.Settings} component={SettingsNavigator} />
      <RootStack.Screen name={NavigatorName.WalletSync} component={LedgerSyncNavigator} />
    </RootStack.Navigator>
  );
}

const GENERAL_OPENED_BY_ITS_LEGACY_ADDRESS: InitialState = {
  index: 1,
  routes: [
    {
      name: NavigatorName.Settings,
      state: {
        index: 1,
        routes: [{ name: ScreenName.SettingsScreen }, { name: ScreenName.GeneralSettings }],
      },
    },
    {
      name: NavigatorName.WalletSync,
      state: { routes: [{ name: ScreenName.WalletSyncManageInstancesSuccess }] },
    },
  ],
};

function getSettingsStack() {
  const rootState = handles.rootNavigation?.getState();
  const settingsState = rootState?.routes.find(
    route => route.name === NavigatorName.Settings,
  )?.state;
  const routeNames = settingsState?.routes.map(route => route.name) ?? [];
  const focusedIndex = settingsState?.index ?? routeNames.length - 1;
  return { routeNames, focusedScreen: routeNames[focusedIndex] };
}

describe("Ledger Sync deletion going back to General", () => {
  beforeEach(() => {
    handles = {};
    render(<Navigators />, {
      overrideInitialState: withFlagOverrides({ newSettings: { enabled: false } }),
      navigationInitialState: GENERAL_OPENED_BY_ITS_LEGACY_ADDRESS,
    });
  });

  it("goes back to the General screen already in the stack without stacking another one", () => {
    act(() => handles.closeLedgerSync?.());

    expect(getSettingsStack()).toEqual({
      routeNames: [ScreenName.SettingsScreen, ScreenName.GeneralSettings],
      focusedScreen: ScreenName.GeneralSettings,
    });
  });

  it("goes back to General again on a later deletion, after leaving it", () => {
    act(() => handles.closeLedgerSync?.());
    act(() => handles.goBackFromGeneral?.());
    expect(getSettingsStack().focusedScreen).toBe(ScreenName.SettingsScreen);

    act(() =>
      handles.rootNavigation?.navigate(NavigatorName.WalletSync, {
        screen: ScreenName.WalletSyncManageInstancesSuccess,
      }),
    );
    act(() => handles.closeLedgerSync?.());

    expect(getSettingsStack().focusedScreen).toBe(ScreenName.GeneralSettings);
  });
});
