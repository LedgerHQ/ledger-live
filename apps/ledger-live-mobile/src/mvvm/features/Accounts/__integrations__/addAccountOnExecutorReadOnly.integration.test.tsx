import React from "react";
import { BackHandler, type HardwareBackPressEvent } from "react-native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { Button, Text } from "@ledgerhq/lumen-ui-rnative";
import { act, render, screen, withFlagOverrides } from "@tests/test-renderer";
import { BaseOnboardingTestScreens } from "@tests/OnboardingTestScreens";
import { http, HttpResponse, server } from "@tests/server";
import { DeviceModelId } from "@ledgerhq/types-devices";
import { mockserverIdentifier, rnBleTransportIdentifier } from "@ledgerhq/live-dmk-mobile";
import { setReadOnlyMode } from "~/actions/settings";
import { NavigatorName, ScreenName } from "~/const";
import RebornBuyDeviceDrawer from "LLM/features/Reborn/drawers/RebornBuyDeviceDrawer";
import { ConnectDeviceRequestProvider } from "LLM/features/Reborn/drawers/ConnectDeviceRequestProvider";
import DeviceSelectionNavigator from "LLM/features/DeviceSelection/Navigator";
import { addKnownDevice } from "~/reducers/knownDevices";
import AddAccountOnExecutor from "../screens/AddAccountOnExecutor";
import { useOpenAddAccountOnExecutor } from "../hooks/useOpenAddAccountOnExecutor";

jest.mock("@features/flow-account-add", () => ({
  AddAccount: () => {
    const { Text: MockText } = jest.requireActual("@ledgerhq/lumen-ui-rnative");
    return <MockText testID="add-account-flow">Add account flow</MockText>;
  },
}));

jest.mock("~/bridge/cache", () => ({
  prepareCurrency: jest.fn().mockResolvedValue(null),
}));

jest.mock("~/components/ModalLock", () => ({ __esModule: true, default: () => null }));

const Stack = createNativeStackNavigator();
const AddAccountsStack = createNativeStackNavigator();
const onCloseNavigation = jest.fn();

let backHandlers: Parameters<typeof BackHandler.addEventListener>[1][] = [];
const backPressEvent: HardwareBackPressEvent = { type: "hardwareBackPress", timeStamp: 0 };
function pressAndroidBack() {
  act(() => {
    [...backHandlers].reverse().some(handler => handler(backPressEvent));
  });
}

function AddAccountsNavigator() {
  return (
    <AddAccountsStack.Navigator>
      <AddAccountsStack.Screen
        name={ScreenName.AddAccountOnExecutor}
        component={AddAccountOnExecutor as React.ComponentType}
      />
    </AddAccountsStack.Navigator>
  );
}

function GlobalAddAccount() {
  const openAddAccountOnExecutor = useOpenAddAccountOnExecutor();
  return (
    <>
      <Button
        testID="open-add-account"
        onPress={() =>
          openAddAccountOnExecutor({
            currency: getCryptoCurrencyById("bitcoin"),
            onCloseNavigation,
          })
        }
      >
        Add account
      </Button>
      <RebornBuyDeviceDrawer />
    </>
  );
}

function Earn() {
  return <Text testID="earn-screen">Earn</Text>;
}

const pairedDevice = {
  id: "device-id",
  name: "Ledger Nano X",
  deviceModelId: DeviceModelId.nanoX,
  transport: rnBleTransportIdentifier,
};

const mockServer = { enabled: true, url: "https://mock-server.test", token: "session-token" };
const mockDevice = { ...pairedDevice, transport: mockserverIdentifier };

type OpenOptions = { readOnly?: boolean; paired?: boolean; onMockServer?: boolean };

async function openAddAccount({ readOnly = true, paired, onMockServer }: OpenOptions = {}) {
  const view = render(
    <ConnectDeviceRequestProvider>
      <Stack.Navigator>
        <Stack.Screen name="Earn" component={Earn} />
        <Stack.Screen name={NavigatorName.AddAccounts} component={AddAccountsNavigator} />
        <Stack.Screen name={NavigatorName.DeviceSelection} component={DeviceSelectionNavigator} />
        <Stack.Screen name={NavigatorName.BaseOnboarding} component={BaseOnboardingTestScreens} />
      </Stack.Navigator>
      <GlobalAddAccount />
    </ConnectDeviceRequestProvider>,
    {
      overrideInitialState: withFlagOverrides(
        { deviceOnboarding: { enabled: true, params: { unifiedEntryPoints: true } } },
        state => ({
          ...state,
          settings: {
            ...state.settings,
            readOnlyModeEnabled: readOnly,
            ...(onMockServer && { mockServer }),
          },
          knownDevices: {
            knownDevices: (paired ?? !readOnly) ? [onMockServer ? mockDevice : pairedDevice] : [],
          },
        }),
      ),
    },
  );
  await view.user.press(screen.getByTestId("open-add-account"));
  return view;
}

describe("Opening add account on the executor", () => {
  let addBackListener: jest.SpyInstance;

  beforeEach(() => {
    onCloseNavigation.mockClear();
    backHandlers = [];
    addBackListener = jest
      .spyOn(BackHandler, "addEventListener")
      .mockImplementation((_event, handler) => {
        backHandlers.push(handler);
        return { remove: () => (backHandlers = backHandlers.filter(h => h !== handler)) };
      });
  });

  afterEach(() => addBackListener.mockRestore());

  it("asks for a device without opening the flow", async () => {
    await openAddAccount();

    expect(await screen.findByTestId("reborn-buy-device-cta")).toBeVisible();
    expect(screen.getByTestId("earn-screen")).toBeVisible();
    expect(screen.queryByTestId("add-account-flow")).toBeNull();
    expect(onCloseNavigation).not.toHaveBeenCalled();
  });

  it("cancels the add account when the user leaves the sheet", async () => {
    const { user } = await openAddAccount();

    await user.press(await screen.findByTestId("reborn-buy-device-buyCta"));

    expect(onCloseNavigation).toHaveBeenCalledTimes(1);
  });

  it("goes back to the caller and cancels when onboarding ends without a device", async () => {
    const { user } = await openAddAccount();

    await user.press(await screen.findByTestId("reborn-buy-device-cta"));
    expect(await screen.findByTestId("onboarding-setupLedger")).toBeVisible();

    pressAndroidBack();

    expect(await screen.findByTestId("earn-screen")).toBeVisible();
    expect(screen.queryByTestId("add-account-flow")).toBeNull();
    expect(onCloseNavigation).toHaveBeenCalledTimes(1);
  });

  it("opens the flow when onboarding ends with a device", async () => {
    const { user, store } = await openAddAccount();

    await user.press(await screen.findByTestId("reborn-buy-device-cta"));
    expect(await screen.findByTestId("onboarding-setupLedger")).toBeVisible();

    act(() => {
      store.dispatch(addKnownDevice(pairedDevice));
      store.dispatch(setReadOnlyMode(false));
    });
    pressAndroidBack();

    expect(await screen.findByTestId("add-account-flow")).toBeVisible();
    expect(onCloseNavigation).not.toHaveBeenCalled();
  });

  it("opens the flow at once when a device is known", async () => {
    await openAddAccount({ readOnly: false });

    expect(await screen.findByTestId("add-account-flow")).toBeVisible();
    expect(onCloseNavigation).not.toHaveBeenCalled();
  });

  it("opens the device list instead of the flow when no device is paired", async () => {
    await openAddAccount({ readOnly: false, paired: false });

    expect(await screen.findByText(/Add a Ledger/i)).toBeVisible();
    expect(screen.queryByTestId("add-account-flow")).toBeNull();
  });

  it("opens the device list when the mock server session of the saved device has ended", async () => {
    server.use(http.get(`${mockServer.url}/*`, () => new HttpResponse(null, { status: 401 })));

    await openAddAccount({ readOnly: false, onMockServer: true });

    expect(await screen.findByText(/Add a Ledger/i)).toBeVisible();
    expect(screen.queryByTestId("add-account-flow")).toBeNull();
  });
});
