import React from "react";
import { Text } from "react-native";
import type { ReactTestInstance } from "react-test-renderer";
import { BehaviorSubject, NEVER } from "rxjs";
import type { InitialState } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { DeviceModelId as DmkDeviceModelId, DeviceStatus } from "@ledgerhq/device-management-kit";
import { DeviceModelId } from "@ledgerhq/types-devices";
import type { Device } from "@ledgerhq/live-common/hw/actions/types";
import { render, screen, withFlagOverrides } from "@tests/test-renderer";
import BaseOnboardingNavigator from "~/components/RootNavigator/BaseOnboardingNavigator";
import { NavigatorName, ScreenName } from "~/const";

const device: Device = {
  deviceId: "device-id",
  deviceName: "Ledger Stax",
  modelId: DeviceModelId.stax,
  wired: false,
};

jest.mock("LLM/features/NotificationsPrompt", () => ({
  useNotificationsPrompt: () => ({ notifyFlowCompleted: jest.fn() }),
}));

// The device boundaries: the device picker scans over BLE, and the device action reads a device
// left in bootloader mode.
jest.mock("~/components/SelectDevice2", () => {
  const { Pressable: Button, Text: Label } = jest.requireActual("react-native");
  return function SelectDevice2Mock({ onSelect }: { onSelect: (picked: Device) => void }) {
    return (
      <Button onPress={() => onSelect(device)}>
        <Label>PICK_DEVICE</Label>
      </Button>
    );
  };
});
jest.mock("~/hooks/deviceActions", () => ({
  useManagerDeviceAction: () => ({
    useHook: () => ({
      device,
      deviceInfo: { isBootloader: true },
      isLoading: false,
      onRetry: jest.fn(),
      onAutoRepair: jest.fn(),
    }),
    mapResult: () => null,
  }),
}));
const mockDmk = {
  listConnectedDevices: () => [
    {
      id: "device-id",
      sessionId: "session-id",
      modelId: DmkDeviceModelId.STAX,
      name: "Ledger Stax",
      type: "BLE",
      transport: "BLE",
    },
  ],
  listenToConnectedDevice: () => NEVER,
  getDeviceSessionState: () => new BehaviorSubject({ deviceStatus: DeviceStatus.CONNECTED }),
  listenToAvailableDevices: () => NEVER,
  executeDeviceAction: () => ({ observable: NEVER, cancel: jest.fn() }),
  sendCommand: jest.fn(),
  disconnect: jest.fn(() => Promise.resolve()),
};
jest.mock("@ledgerhq/live-dmk-mobile", () => ({
  ...jest.requireActual("@ledgerhq/live-dmk-mobile"),
  useDeviceManagementKit: () => mockDmk,
}));

const Root = createNativeStackNavigator();
const Base = () => <Text>BASE_NAVIGATOR</Text>;

const firstRun: InitialState = {
  routes: [
    {
      name: NavigatorName.BaseOnboarding,
      state: {
        routes: [
          {
            name: NavigatorName.Onboarding,
            state: {
              routes: [
                {
                  name: ScreenName.OnboardingPairNew,
                  params: { deviceModelId: DeviceModelId.stax },
                },
              ],
            },
          },
        ],
      },
    },
  ],
};

const reOnboarding: InitialState = {
  routes: [{ name: NavigatorName.Base }, ...(firstRun.routes ?? [])],
};

function renderOnboarding(navigationInitialState = firstRun) {
  return render(
    <Root.Navigator screenOptions={{ headerShown: false, animation: "none" }}>
      <Root.Screen name={NavigatorName.BaseOnboarding} component={BaseOnboardingNavigator} />
      <Root.Screen name={NavigatorName.Base} component={Base} />
    </Root.Navigator>,
    {
      navigationInitialState,
      overrideInitialState: withFlagOverrides({ ldmkOsUpdates: { enabled: true } }),
    },
  );
}

type User = ReturnType<typeof renderOnboarding>["user"];

async function startRepair(user: User) {
  await user.press(screen.getByText("PICK_DEVICE"));
  await user.press(await screen.findByText("Continue"));
}

async function stopRepair(user: User) {
  await user.press(await screen.findByTestId("os-update-close-button"));
  await user.press(screen.getByTestId("os-update-close-confirmation-cancel"));
}

function getScreenSwipes(element: ReactTestInstance) {
  const swipes: unknown[] = [];
  for (let node = element.parent; node; node = node.parent) {
    if (String(node.type) === "RNSScreen") {
      swipes.push(node.props.gestureEnabled);
    }
  }
  return swipes;
}

describe("Bootloader repair from the device pairing of the onboarding", () => {
  it("starts the repair of the device found in bootloader mode", async () => {
    const { user } = renderOnboarding();

    await startRepair(user);

    expect(await screen.findByTestId("os-update-preparing-screen")).toBeVisible();
  });

  it("gives the device pairing back for the device to be picked again once the repair is stopped", async () => {
    const { user } = renderOnboarding();
    await startRepair(user);

    await stopRepair(user);

    expect(await screen.findByText("PICK_DEVICE")).toBeVisible();
    expect(screen.queryByText("Continue")).toBeNull();
    expect(screen.queryByTestId("os-update-preparing-screen")).toBeNull();
  });

  it("reads the device again once it is picked after the repair", async () => {
    const { user } = renderOnboarding();
    await startRepair(user);
    await stopRepair(user);

    await user.press(await screen.findByText("PICK_DEVICE"));

    expect(await screen.findByText("Continue")).toBeVisible();
  });

  it("turns off the iOS swipe of every screen holding the running repair", async () => {
    const { user } = renderOnboarding(reOnboarding);
    await startRepair(user);

    const swipes = getScreenSwipes(await screen.findByTestId("os-update-preparing-screen"));

    expect(swipes).toEqual([false, false]);
  });

  it("gives the swipe back to the onboarding once the repair is stopped", async () => {
    const { user } = renderOnboarding(reOnboarding);
    await startRepair(user);

    await stopRepair(user);

    expect(getScreenSwipes(await screen.findByText("PICK_DEVICE"))).not.toContain(false);
  });

  it("keeps the user in the onboarding when the app was already onboarded once", async () => {
    const { user } = renderOnboarding(reOnboarding);
    await startRepair(user);

    await stopRepair(user);

    expect(await screen.findByText("PICK_DEVICE")).toBeVisible();
    expect(screen.queryByText("BASE_NAVIGATOR")).toBeNull();
  });
});
