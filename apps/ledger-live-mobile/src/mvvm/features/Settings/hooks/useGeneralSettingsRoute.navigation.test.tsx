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

function General() {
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
      navigation.dispatch(StackActions.popTo(NavigatorName.Settings, getGeneralSettingsRoute()));
  }, [navigation, getGeneralSettingsRoute]);
  return <Text>Ledger Sync deleted</Text>;
}

function SettingsNavigator() {
  return (
    <SettingsStack.Navigator>
      <SettingsStack.Screen name={ScreenName.SettingsScreen} component={SettingsHome} />
      <SettingsStack.Screen name={ScreenName.SettingsSection} component={General} />
      <SettingsStack.Screen name={ScreenName.GeneralSettings} component={General} />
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

function stateWithGeneralOpen(generalRoute: { name: string; params?: object }): InitialState {
  return {
    index: 1,
    routes: [
      {
        name: NavigatorName.Settings,
        state: { index: 1, routes: [{ name: ScreenName.SettingsScreen }, generalRoute] },
      },
      {
        name: NavigatorName.WalletSync,
        state: { routes: [{ name: ScreenName.WalletSyncManageInstancesSuccess }] },
      },
    ],
  };
}

function getSettingsStack() {
  const rootState = handles.rootNavigation?.getState();
  const settingsState = rootState?.routes.find(
    route => route.name === NavigatorName.Settings,
  )?.state;
  const routeNames = settingsState?.routes.map(route => route.name) ?? [];
  const focusedIndex = settingsState?.index ?? routeNames.length - 1;
  return { routeNames, focusedScreen: routeNames[focusedIndex] };
}

describe.each([
  [
    "the new Settings",
    true,
    ScreenName.SettingsSection,
    { name: ScreenName.SettingsSection, params: { section: "general" } },
  ],
  ["the legacy Settings", false, ScreenName.GeneralSettings, { name: ScreenName.GeneralSettings }],
])(
  "Ledger Sync deletion going back to General with %s",
  (_label, isNewSettingsEnabled, generalName, generalRoute) => {
    beforeEach(() => {
      handles = {};
      render(<Navigators />, {
        overrideInitialState: withFlagOverrides({ newSettings: { enabled: isNewSettingsEnabled } }),
        navigationInitialState: stateWithGeneralOpen(generalRoute),
      });
    });

    it("goes back to the General screen already in the stack without stacking another one", () => {
      act(() => handles.closeLedgerSync?.());

      expect(getSettingsStack()).toEqual({
        routeNames: [ScreenName.SettingsScreen, generalName],
        focusedScreen: generalName,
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

      expect(getSettingsStack().focusedScreen).toBe(generalName);
    });
  },
);
