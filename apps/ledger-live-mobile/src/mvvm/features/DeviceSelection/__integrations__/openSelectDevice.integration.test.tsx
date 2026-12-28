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
import { setReadOnlyMode } from "~/actions/settings";
import { NavigatorName } from "~/const";
import { AddAccountContexts } from "LLM/features/Accounts/screens/AddAccount/enums";
import RebornBuyDeviceDrawer from "LLM/features/Reborn/drawers/RebornBuyDeviceDrawer";
import { ConnectDeviceRequestProvider } from "LLM/features/Reborn/drawers/ConnectDeviceRequestProvider";
import DeviceSelectionNavigator from "../Navigator";
import { useOpenSelectDevice } from "../hooks/useOpenSelectDevice";

const Stack = createNativeStackNavigator();
const onCloseNavigation = jest.fn();

// Jest runs as iOS: call the back listeners like Android, newest first.
let backHandlers: Parameters<typeof BackHandler.addEventListener>[1][] = [];
const backPressEvent: HardwareBackPressEvent = { type: "hardwareBackPress", timeStamp: 0 };
function pressAndroidBack() {
  act(() => {
    [...backHandlers].reverse().some(handler => handler(backPressEvent));
  });
}

// Like the global modular drawer: rendered next to the screens, not inside one.
let gatedCurrencyId = "ethereum";

function GlobalAddAccount() {
  const openSelectDevice = useOpenSelectDevice();
  return (
    <>
      <Button
        testID="earn-add-account"
        onPress={() =>
          openSelectDevice({
            currency: getCryptoCurrencyById(gatedCurrencyId),
            context: AddAccountContexts.AddAccounts,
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

async function openAddAccount({ readOnly = true } = {}) {
  const view = render(
    <ConnectDeviceRequestProvider>
      <Stack.Navigator>
        <Stack.Screen name="Earn" component={Earn} />
        <Stack.Screen name={NavigatorName.DeviceSelection} component={DeviceSelectionNavigator} />
        <Stack.Screen name={NavigatorName.BaseOnboarding} component={BaseOnboardingTestScreens} />
      </Stack.Navigator>
      <GlobalAddAccount />
    </ConnectDeviceRequestProvider>,
    {
      overrideInitialState: withFlagOverrides({
        deviceOnboarding: { enabled: true, params: { unifiedEntryPoints: true } },
      }),
    },
  );
  if (!readOnly) {
    act(() => {
      view.store.dispatch(setReadOnlyMode(false));
    });
  }
  await view.user.press(screen.getByTestId("earn-add-account"));
  return view;
}

describe("Add account from a live app", () => {
  let addBackListener: jest.SpyInstance;

  beforeEach(() => {
    onCloseNavigation.mockClear();
    gatedCurrencyId = "ethereum";
    backHandlers = [];
    addBackListener = jest
      .spyOn(BackHandler, "addEventListener")
      .mockImplementation((_event, handler) => {
        backHandlers.push(handler);
        return { remove: () => (backHandlers = backHandlers.filter(h => h !== handler)) };
      });
  });

  afterEach(() => addBackListener.mockRestore());

  it("should ask for a device on the same screen in read-only mode", async () => {
    await openAddAccount();

    expect(await screen.findByTestId("reborn-buy-device-cta")).toBeVisible();
    expect(screen.getByTestId("earn-screen")).toBeVisible();
    expect(screen.queryByText(/Add a Ledger/i)).toBeNull();
    expect(onCloseNavigation).not.toHaveBeenCalled();
  });

  it("should cancel the add account when the user leaves the sheet", async () => {
    const { user } = await openAddAccount();

    await user.press(await screen.findByTestId("reborn-buy-device-buyCta"));

    expect(onCloseNavigation).toHaveBeenCalledTimes(1);
  });

  it("should go back to the caller and cancel when onboarding ends without a device", async () => {
    const { user } = await openAddAccount();

    await user.press(await screen.findByTestId("reborn-buy-device-cta"));
    expect(await screen.findByTestId("onboarding-setupLedger")).toBeVisible();
    expect(onCloseNavigation).not.toHaveBeenCalled();

    pressAndroidBack();

    expect(await screen.findByTestId("earn-screen")).toBeVisible();
    expect(screen.queryByText(/Add a Ledger/i)).toBeNull();
    expect(onCloseNavigation).toHaveBeenCalledTimes(1);
  });

  it("should show the device list when onboarding ends with a device", async () => {
    const { user, store } = await openAddAccount();

    await user.press(await screen.findByTestId("reborn-buy-device-cta"));
    expect(await screen.findByTestId("onboarding-setupLedger")).toBeVisible();

    act(() => {
      store.dispatch(setReadOnlyMode(false));
    });
    pressAndroidBack();

    expect(await screen.findByText(/Add a Ledger/i)).toBeVisible();
    expect(onCloseNavigation).not.toHaveBeenCalled();
  });

  it("should open the device list at once when a device is known", async () => {
    await openAddAccount({ readOnly: false });

    expect(await screen.findByText(/Add a Ledger/i)).toBeVisible();
    expect(onCloseNavigation).not.toHaveBeenCalled();
  });

  describe("for a currency with a region probe", () => {
    const rpcUri = evmDefaults.adi.node.type === "external" ? evmDefaults.adi.node.uri : "";
    const adiChainId = `0x${evmDefaults.adi.chainId.toString(16)}`;

    function mockAdi(explorerStatus: number, rpcStatus = 200) {
      server.use(
        http.get(
          "*/api/v2/config/backend-version",
          () => new HttpResponse(null, { status: explorerStatus }),
        ),
        http.post(rpcUri, () =>
          rpcStatus === 200
            ? HttpResponse.json({ jsonrpc: "2.0", id: 1, result: adiChainId })
            : new HttpResponse(null, { status: rpcStatus }),
        ),
      );
    }

    beforeEach(() => {
      gatedCurrencyId = "adi";
    });

    it("shows the region block instead of the device list when the region is restricted", async () => {
      mockAdi(403);

      await openAddAccount({ readOnly: false });

      expect(await screen.findByTestId("region-restricted-learn-more")).toBeOnTheScreen();
      expect(screen.queryByText(/Add a Ledger/i)).toBeNull();
      expect(onCloseNavigation).toHaveBeenCalledTimes(1);
    });

    it("shows the region block, not the buy-device drawer, in read-only mode", async () => {
      mockAdi(403);

      const { store } = await openAddAccount();

      expect(await screen.findByTestId("region-restricted-learn-more")).toBeOnTheScreen();
      expect(rebornBuyDeviceDrawerStateSelector(store.getState()).isOpen).toBe(false);
    });

    it("shows the device list when the explorer and the rpc both fail", async () => {
      mockAdi(500, 500);

      const { store } = await openAddAccount({ readOnly: false });

      expect(await screen.findByText(/Add a Ledger/i)).toBeVisible();
      expect(store.getState().currencyRegionRestrictedDrawer.isOpen).toBe(false);
    });
  });
});
