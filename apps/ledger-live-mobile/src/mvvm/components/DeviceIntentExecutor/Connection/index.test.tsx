import React from "react";
import { Text } from "react-native";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import {
  connectDevice,
  ConnectDeviceUIStateTypes,
  useDeviceManagementKit,
} from "@ledgerhq/live-dmk-mobile";
import { render, screen, withFlagOverrides } from "@tests/test-renderer";
import { BASE_NAVIGATOR_ID, NavigatorName } from "~/const";
import { DeviceIntentTrackingProvider } from "../utils/DeviceIntentTrackingContext";
import Connection from ".";

jest.mock("@ledgerhq/live-dmk-mobile", () => ({
  ...jest.requireActual("@ledgerhq/live-dmk-mobile"),
  connectDevice: jest.fn(),
  useDeviceManagementKit: jest.fn(),
}));

const RootStack = createNativeStackNavigator();
const BaseStack = createNativeStackNavigator();
const MainTabs = createBottomTabNavigator();

const Portfolio = () => <Text>Portfolio screen</Text>;
const Earn = () => <Text>Earn screen</Text>;
const MyWalletNavigator = () => <Text>My Wallet screen</Text>;
const BuyDeviceNavigator = () => <Text>Buy device screen</Text>;

const Main = () => (
  <MainTabs.Navigator>
    <MainTabs.Screen name="Portfolio" component={Portfolio} />
    <MainTabs.Screen name="Earn" component={Earn} />
  </MainTabs.Navigator>
);

const BaseNavigator = () => (
  <BaseStack.Navigator id={BASE_NAVIGATOR_ID} screenOptions={{ headerShown: false }}>
    <BaseStack.Screen name={NavigatorName.Main} component={Main} />
    <BaseStack.Screen name={NavigatorName.MyWallet} component={MyWalletNavigator} />
    <BaseStack.Screen name={NavigatorName.BuyDevice} component={BuyDeviceNavigator} />
  </BaseStack.Navigator>
);

const RootNavigator = () => (
  <RootStack.Navigator screenOptions={{ headerShown: false }}>
    <RootStack.Screen name={NavigatorName.Base} component={BaseNavigator} />
  </RootStack.Navigator>
);

function renderConnectionAboveTheNavigators() {
  return render(
    <>
      <RootNavigator />
      <DeviceIntentTrackingProvider value={{ sourceFlow: "earn" }}>
        <Connection
          deviceConnectionParams={{ acceptedDeviceModelIds: [] }}
          onConnected={jest.fn()}
          onClose={jest.fn()}
        />
      </DeviceIntentTrackingProvider>
    </>,
    { overrideInitialState: withFlagOverrides({ buyDeviceFromLive: { enabled: true } }) },
  );
}

describe("Connection above the navigators", () => {
  beforeEach(() => {
    jest
      .mocked(useDeviceManagementKit)
      .mockReturnValue({ id: "dmk" } as unknown as NonNullable<
        ReturnType<typeof useDeviceManagementKit>
      >);
    jest.mocked(connectDevice).mockReturnValue({
      subscribe: (observer: { next: (state: { type: string }) => void }) => {
        observer.next({ type: ConnectDeviceUIStateTypes.NoKnownDevice });
        return { unsubscribe: jest.fn() };
      },
    } as unknown as ReturnType<typeof connectDevice>);
  });

  it("should open My Wallet when the user asks to connect a Ledger device", async () => {
    const { user } = renderConnectionAboveTheNavigators();
    expect(await screen.findByText("Portfolio screen")).toBeVisible();

    await user.press(await screen.findByText("Connect Ledger device"));

    expect(await screen.findByText("My Wallet screen")).toBeVisible();
  });

  it("should open the buy device flow when the user has no Ledger device", async () => {
    const { user } = renderConnectionAboveTheNavigators();
    expect(await screen.findByText("Portfolio screen")).toBeVisible();

    await user.press(await screen.findByText("I don’t have a Ledger device"));

    expect(await screen.findByText("Buy device screen")).toBeVisible();
  });
});
