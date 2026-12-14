import React from "react";
import { DeviceModelId } from "@ledgerhq/types-devices";
import { OnboardingStep } from "@ledgerhq/live-common/hw/extractOnboardingState";
import { render, userEvent, withFlagOverrides } from "@tests/test-renderer";
import type { ReactTestInstance } from "react-test-renderer";
import type { State } from "~/reducers/types";
import { OsUpdateFlowMode } from "@features/flow-device-os-update";
import { SyncOnboarding } from "./index";

jest.mock("@ledgerhq/live-common/onboarding/hooks/useOnboardingStatePolling", () => ({
  useOnboardingStatePolling: () => polling,
}));

jest.mock("@ledgerhq/live-common/deviceSDK/hooks/useToggleOnboardingEarlyChecks", () => ({
  useToggleOnboardingEarlyCheck: () => ({ state: { toggleStatus: "none" } }),
}));

jest.mock("./AutoRepairDrawer", () => ({
  __esModule: true,
  default: ({ isOpen }: { isOpen?: boolean }) => {
    const React = jest.requireActual<typeof import("react")>("react");
    const { Text } = jest.requireActual<typeof import("react-native")>("react-native");
    return isOpen
      ? React.createElement(Text, { testID: "auto-repair-drawer" }, "Auto repair")
      : null;
  },
}));

jest.mock("./EarlySecurityCheck", () => ({ EarlySecurityCheck: () => null }));

jest.mock("./EarlySecurityCheckMandatoryDrawer", () => {
  const React = jest.requireActual<typeof import("react")>("react");
  const { Pressable, Text } = jest.requireActual<typeof import("react-native")>("react-native");
  return {
    __esModule: true,
    default: ({ isOpen, onCancel }: { isOpen?: boolean; onCancel?: () => void }) =>
      isOpen
        ? React.createElement(
            Pressable,
            { testID: "cancel-checks", onPress: onCancel },
            React.createElement(Text, null, "Cancel Checks"),
          )
        : null,
  };
});

jest.mock(
  "LLM/features/Onboarding/screens/SyncOnboardingCompanion/components/TwoStepSyncOnboardingCompanion",
  () => ({ __esModule: true, default: () => null }),
);

const device = {
  deviceId: "device-id",
  deviceName: "Ledger Stax",
  modelId: DeviceModelId.stax,
  wired: false,
};

let polling: {
  onboardingState: { currentOnboardingStep: OnboardingStep; isOnboarded: boolean } | null;
  allowedError: null;
  fatalError: null;
  resetStates: () => void;
  lockedDevice: false;
};

const idlePolling = {
  onboardingState: null,
  allowedError: null,
  fatalError: null,
  resetStates: () => undefined,
  lockedDevice: false as const,
};

function renderScreen({
  backReturnsToPrevious,
  hasCompletedOnboarding = false,
  isOsUpdatesEnabled = false,
}: {
  backReturnsToPrevious?: boolean;
  hasCompletedOnboarding?: boolean;
  isOsUpdatesEnabled?: boolean;
}) {
  const parentGoBack = jest.fn();
  const rootReset = jest.fn();
  const root = {
    reset: rootReset,
    getState: () => ({ routes: [{ name: "BaseOnboarding" }] }),
    getParent: () => undefined,
  };
  const parent = { goBack: parentGoBack, getParent: () => root };
  const navigation = {
    setOptions: jest.fn(),
    popToTop: jest.fn(),
    goBack: jest.fn(),
    navigate: jest.fn(),
    getParent: () => parent,
  };
  const view = render(
    <SyncOnboarding
      navigation={navigation as never}
      route={
        {
          key: "sync",
          name: "SyncOnboardingCompanion",
          params: { device, backReturnsToPrevious },
        } as never
      }
    />,
    {
      overrideInitialState: (state: State) => {
        const flagged = withFlagOverrides({ ldmkOsUpdates: { enabled: isOsUpdatesEnabled } })(
          state,
        );
        return { ...flagged, settings: { ...flagged.settings, hasCompletedOnboarding } };
      },
    },
  );

  return { navigation, parentGoBack, rootReset, view };
}

async function cancelChecks(view: { findByTestId: (id: string) => Promise<ReactTestInstance> }) {
  let current: ReactTestInstance | null = await view.findByTestId("cancel-checks");
  while (current && typeof current.props.onPress !== "function") {
    current = current.parent;
  }
  current?.props.onPress();
}

async function pressHeaderBack(navigation: { setOptions: jest.Mock }) {
  const header = navigation.setOptions.mock.calls.at(-1)?.[0].header as () => React.ReactElement;
  const headerView = render(header());
  await userEvent.press(headerView.getByTestId("navigation-header-back-button"));
}

describe("SyncOnboarding back", () => {
  beforeEach(() => {
    polling = idlePolling;
  });

  it("should return to the previous screen when the fallback opened the checks", async () => {
    const { navigation, parentGoBack } = renderScreen({ backReturnsToPrevious: true });

    await pressHeaderBack(navigation);

    expect(parentGoBack).toHaveBeenCalledTimes(1);
    expect(navigation.popToTop).not.toHaveBeenCalled();
  });

  it("should keep the setup exit when the checks were not opened above a previous screen", async () => {
    const { navigation, parentGoBack } = renderScreen({
      backReturnsToPrevious: false,
      hasCompletedOnboarding: true,
    });

    await pressHeaderBack(navigation);

    expect(parentGoBack).not.toHaveBeenCalled();
    expect(navigation.popToTop).toHaveBeenCalledTimes(1);
  });

  it("should return to the previous screen when the genuine check is cancelled", async () => {
    polling = {
      ...idlePolling,
      onboardingState: {
        currentOnboardingStep: OnboardingStep.OnboardingEarlyCheck,
        isOnboarded: false,
      },
    };
    const { navigation, parentGoBack, view } = renderScreen({ backReturnsToPrevious: true });

    await pressHeaderBack(navigation);
    await cancelChecks(view);

    expect(parentGoBack).toHaveBeenCalledTimes(1);
    expect(navigation.popToTop).not.toHaveBeenCalled();
  });

  it("should leave the checks when the genuine check is cancelled from setup", async () => {
    polling = {
      ...idlePolling,
      onboardingState: {
        currentOnboardingStep: OnboardingStep.OnboardingEarlyCheck,
        isOnboarded: false,
      },
    };
    const { navigation, parentGoBack, view } = renderScreen({ backReturnsToPrevious: false });

    await pressHeaderBack(navigation);
    await cancelChecks(view);

    expect(parentGoBack).not.toHaveBeenCalled();
    expect(navigation.popToTop).toHaveBeenCalledTimes(1);
  });
});

const bootloaderPolling = () => ({
  ...idlePolling,
  fatalError: { name: "UnexpectedBootloader" } as never,
  resetStates: jest.fn(),
});

describe("SyncOnboarding bootloader", () => {
  it("should open the OS update flow in repair mode when the OS updates are enabled", () => {
    polling = bootloaderPolling();

    const { navigation, view } = renderScreen({ isOsUpdatesEnabled: true });

    expect(navigation.navigate).toHaveBeenCalledTimes(1);
    expect(navigation.navigate).toHaveBeenCalledWith("SyncOnboardingOsUpdate", {
      device,
      mode: OsUpdateFlowMode.BOOTLOADER_REPAIR,
      onBackFromUpdate: expect.any(Function),
    });
    expect(view.queryByTestId("auto-repair-drawer")).toBeNull();
  });

  it("should keep the legacy auto repair drawer when the OS updates are disabled", () => {
    polling = bootloaderPolling();

    const { navigation, view } = renderScreen({ isOsUpdatesEnabled: false });

    expect(navigation.navigate).not.toHaveBeenCalled();
    expect(view.getByTestId("auto-repair-drawer")).toBeVisible();
  });

  it("should clear the bootloader error and open a fresh device selection when leaving the OS update flow", () => {
    const resetStates = jest.fn();
    polling = { ...bootloaderPolling(), resetStates };
    const { navigation, parentGoBack, rootReset } = renderScreen({
      isOsUpdatesEnabled: true,
      backReturnsToPrevious: true,
    });
    const { onBackFromUpdate } = navigation.navigate.mock.calls[0][1];

    onBackFromUpdate("start");

    expect(resetStates).toHaveBeenCalledTimes(1);
    expect(parentGoBack).not.toHaveBeenCalled();
    expect(rootReset).toHaveBeenCalledWith({
      index: 0,
      routes: [
        {
          name: "BaseOnboarding",
          state: {
            routes: [
              {
                name: "Onboarding",
                state: {
                  routes: [
                    { name: "OnboardingWelcome" },
                    { name: "OnboardingPostWelcomeSelection" },
                    { name: "OnboardingDeviceSelection" },
                  ],
                },
              },
            ],
          },
        },
      ],
    });
  });
});
