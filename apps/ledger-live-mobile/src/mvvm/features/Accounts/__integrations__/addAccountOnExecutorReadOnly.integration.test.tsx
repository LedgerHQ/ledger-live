import React from "react";
import { BackHandler, type HardwareBackPressEvent } from "react-native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { Button, Text } from "@ledgerhq/lumen-ui-rnative";
import { rebornBuyDeviceDrawerStateSelector } from "~/reducers/rebornBuyDeviceDrawer";
import { evmDefaults } from "@ledgerhq/coin-evm/config";
import { server, http, HttpResponse } from "@tests/server";
import { RegionRestrictedDrawer } from "LLM/features/Accounts/components/RegionRestrictedDrawer";
import { act, render, screen, withFlagOverrides } from "@tests/test-renderer";
import { BaseOnboardingTestScreens } from "@tests/OnboardingTestScreens";
import { DeviceModelId } from "@ledgerhq/types-devices";
import { rnBleTransportIdentifier } from "@ledgerhq/live-dmk-mobile";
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

let gatedCurrencyId = "bitcoin";

function GlobalAddAccount() {
  const openAddAccountOnExecutor = useOpenAddAccountOnExecutor();
  return (
    <>
      <Button
        testID="open-add-account"
        onPress={() =>
          openAddAccountOnExecutor({
            currency: getCryptoCurrencyById(gatedCurrencyId),
            onCloseNavigation,
          })
        }
      >
        Add account
      </Button>
      <RebornBuyDeviceDrawer />
      <RegionRestrictedDrawer />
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

type OpenOptions = { readOnly?: boolean; paired?: boolean };

async function openAddAccount({ readOnly = true, paired }: OpenOptions = {}) {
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
          settings: { ...state.settings, readOnlyModeEnabled: readOnly },
          knownDevices: { knownDevices: (paired ?? !readOnly) ? [pairedDevice] : [] },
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
    gatedCurrencyId = "bitcoin";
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

  it("blocks a restricted currency before the flow opens, even in read-only mode", async () => {
    gatedCurrencyId = "adi";
    const rpcUri = evmDefaults.adi.node.type === "external" ? evmDefaults.adi.node.uri : "";
    server.use(
      http.get("*/api/v2/config/backend-version", () => new HttpResponse(null, { status: 403 })),
      http.post(rpcUri, () =>
        HttpResponse.json({
          jsonrpc: "2.0",
          id: 1,
          result: `0x${evmDefaults.adi.chainId.toString(16)}`,
        }),
      ),
    );

    const { store } = await openAddAccount();

    expect(await screen.findByTestId("region-restricted-learn-more")).toBeOnTheScreen();
    expect(screen.queryByTestId("add-account-flow")).toBeNull();
    expect(rebornBuyDeviceDrawerStateSelector(store.getState()).isOpen).toBe(false);
    expect(onCloseNavigation).toHaveBeenCalledTimes(1);
  });

  it("opens the device list instead of the flow when no device is paired", async () => {
    await openAddAccount({ readOnly: false, paired: false });

    expect(await screen.findByText(/Add a Ledger/i)).toBeVisible();
    expect(screen.queryByTestId("add-account-flow")).toBeNull();
  });
});
