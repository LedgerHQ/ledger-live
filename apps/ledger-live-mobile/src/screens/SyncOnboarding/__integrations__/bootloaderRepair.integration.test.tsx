import React from "react";
import { Text } from "react-native";
import type { ReactTestInstance } from "react-test-renderer";
import { BehaviorSubject, NEVER } from "rxjs";
import type { InitialState } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { DeviceModelId as DmkDeviceModelId, DeviceStatus } from "@ledgerhq/device-management-kit";
import { DeviceModelId } from "@ledgerhq/types-devices";
import { render, screen, withFlagOverrides } from "@tests/test-renderer";
import BaseOnboardingNavigator from "~/components/RootNavigator/BaseOnboardingNavigator";
import { NavigatorName, ScreenName } from "~/const";

const mockResetStates = jest.fn();
let mockPolling: Record<string, unknown>;

jest.mock("@ledgerhq/live-common/onboarding/hooks/useOnboardingStatePolling", () => ({
  useOnboardingStatePolling: () => mockPolling,
}));
jest.mock("@ledgerhq/live-common/deviceSDK/hooks/useToggleOnboardingEarlyChecks", () => ({
  useToggleOnboardingEarlyCheck: () => ({ state: { toggleStatus: "none" } }),
}));
jest.mock("~/screens/SyncOnboarding/AutoRepairDrawer", () => ({
  __esModule: true,
  default: ({ isOpen }: { isOpen: boolean }) => (isOpen ? <Text>LEGACY_AUTO_REPAIR</Text> : null),
}));
jest.mock("~/screens/SyncOnboarding/EarlySecurityCheck", () => ({
  EarlySecurityCheck: () => null,
}));
jest.mock(
  "LLM/features/Onboarding/screens/SyncOnboardingCompanion/components/TwoStepSyncOnboardingCompanion",
  () => ({ __esModule: true, default: () => null }),
);
// The pairing scans over BLE: once done, it only shows its finished state.
jest.mock("~/components/BleDevicePairingFlow", () => ({
  __esModule: true,
  default: () => {
    const { Text: Label } = jest.requireActual("react-native");
    return <Label>FINISHED_PAIRING</Label>;
  },
}));

// The device boundary: a device connected over BLE that never answers.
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

const device = {
  deviceId: "device-id",
  deviceName: "Ledger Stax",
  modelId: DeviceModelId.stax,
  wired: false,
};
const BASE = "BASE";

const Root = createNativeStackNavigator();
const Base = () => <Text>{BASE}</Text>;

const syncOnboarding = {
  name: NavigatorName.BaseOnboarding,
  state: {
    routes: [
      {
        name: NavigatorName.SyncOnboarding,
        state: { routes: [{ name: ScreenName.SyncOnboardingCompanion, params: { device } }] },
      },
    ],
  },
};

const firstRunAfterPairing: InitialState = {
  routes: [
    {
      name: NavigatorName.BaseOnboarding,
      state: {
        routes: [
          {
            name: NavigatorName.Onboarding,
            state: { routes: [{ name: ScreenName.OnboardingBleDevicePairingFlow }] },
          },
        ],
      },
    },
    syncOnboarding,
  ],
};

const reOnboarding: InitialState = { routes: [{ name: NavigatorName.Base }, syncOnboarding] };

function renderOnboarding({
  isOsUpdatesEnabled = true,
  navigationInitialState = firstRunAfterPairing,
}: { isOsUpdatesEnabled?: boolean; navigationInitialState?: InitialState } = {}) {
  return render(
    <Root.Navigator screenOptions={{ headerShown: false, animation: "none" }}>
      <Root.Screen name={NavigatorName.Base} component={Base} />
      <Root.Screen name={NavigatorName.BaseOnboarding} component={BaseOnboardingNavigator} />
    </Root.Navigator>,
    {
      overrideInitialState: withFlagOverrides({ ldmkOsUpdates: { enabled: isOsUpdatesEnabled } }),
      navigationInitialState,
    },
  );
}

async function stopRepair(user: ReturnType<typeof renderOnboarding>["user"]) {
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

describe("Bootloader repair during the onboarding sync", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockPolling = {
      onboardingState: null,
      allowedError: null,
      fatalError: { name: "UnexpectedBootloader" },
      resetStates: mockResetStates.mockImplementation(() => {
        mockPolling = { ...mockPolling, fatalError: null };
      }),
      lockedDevice: false,
    };
  });

  it("starts the repair right away when the OS updates are enabled", async () => {
    renderOnboarding();

    expect(await screen.findByTestId("os-update-preparing-screen")).toBeVisible();
    expect(screen.queryByText("LEGACY_AUTO_REPAIR")).toBeNull();
  });

  it("turns off the iOS swipe of every screen holding the running repair", async () => {
    renderOnboarding({ navigationInitialState: reOnboarding });

    const swipes = getScreenSwipes(await screen.findByTestId("os-update-preparing-screen"));

    expect(swipes).toEqual([false, false, false]);
  });

  it("opens a fresh device selection instead of the finished pairing once the repair is stopped", async () => {
    const { user } = renderOnboarding();

    await stopRepair(user);

    expect(await screen.findByTestId("onboarding-device-selection-stax")).toBeVisible();
    expect(screen.queryByText("FINISHED_PAIRING")).toBeNull();
    expect(screen.queryByTestId("os-update-preparing-screen")).toBeNull();
    expect(mockResetStates).toHaveBeenCalledTimes(1);
  });

  it("keeps the wallet behind the device selection when the app was already onboarded once", async () => {
    const { user } = renderOnboarding({ navigationInitialState: reOnboarding });

    await stopRepair(user);

    expect(await screen.findByTestId("onboarding-device-selection-stax")).toBeVisible();
    expect(screen.getByText(BASE, { includeHiddenElements: true })).toBeOnTheScreen();
  });

  it("keeps the legacy auto repair when the OS updates are disabled", () => {
    renderOnboarding({ isOsUpdatesEnabled: false });

    expect(screen.getByText("LEGACY_AUTO_REPAIR")).toBeVisible();
    expect(screen.queryByTestId("os-update-preparing-screen")).toBeNull();
  });
});
