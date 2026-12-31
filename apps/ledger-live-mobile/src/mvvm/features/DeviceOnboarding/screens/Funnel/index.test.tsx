import React from "react";
import { DeviceModelId } from "@ledgerhq/types-devices";
import { act, render, screen, within } from "@tests/test-renderer";
import { i18n } from "~/context/Locale";
import type { DeviceOnboardingSession } from "LLM/features/DeviceOnboarding/hooks/useDeviceOnboarding";
import {
  type DeviceOnboardingHost,
  useDeviceOnboardingSession,
} from "LLM/features/DeviceOnboarding/hooks/DeviceOnboardingProvider";
import {
  checksTestIds,
  funnelTestIds,
  quitConfirmationTestIds,
  reconnectSheetTestIds,
  stageTitleTestId,
} from "@features/flow-device-onboarding/testing";
import { powerOnAfterUpdateDelayMs } from "LLM/features/DeviceOnboarding/utils/deviceOff";
import { DeviceOnboardingFunnel } from "./index";

jest.mock("@react-navigation/native", () => ({
  ...jest.requireActual<typeof import("@react-navigation/native")>("@react-navigation/native"),
  useNavigation: () => ({
    goBack: jest.fn(),
    addListener: () => jest.fn(),
  }),
  useRoute: () => ({ params: { wasReadOnlyAtEntry: true } }),
}));

jest.mock("LLM/features/DeviceOnboarding/hooks/DeviceOnboardingProvider", () => ({
  useDeviceOnboardingSession: jest.fn(),
  useOnboardingOsUpdateEnabled: () => false,
  useDeviceOnboardingHost: (_host: DeviceOnboardingHost) => undefined,
}));

jest.mock("LLM/features/DeviceOnboarding/hooks/useFirmwareUpdateHandoverAdapter", () => ({
  useFirmwareUpdateHandoverAdapter: () => ({ close: jest.fn() }),
}));

jest.mock("~/components/QueuedDrawer", () => {
  const { View } = jest.requireActual("react-native");
  return function QueuedDrawerMock({
    isRequestingToBeOpened,
    children,
  }: {
    isRequestingToBeOpened?: boolean;
    children?: React.ReactNode;
  }) {
    if (!isRequestingToBeOpened) return null;
    return <View>{children}</View>;
  };
});

jest.mock("@ledgerhq/lumen-ui-rnative", () => {
  const actual = jest.requireActual("@ledgerhq/lumen-ui-rnative");
  const RN = jest.requireActual("react-native");

  return {
    ...actual,
    BottomSheetHeader: () => null,
    BottomSheetView: ({ children }: { children?: React.ReactNode }) => (
      <RN.View>{children}</RN.View>
    ),
  };
});

jest.mock("@shared/ui-queued-bottom-sheet", () => ({
  ...jest.requireActual("@shared/ui-queued-bottom-sheet"),
  QueuedBottomSheet: jest.requireActual("@shared/ui-queued-bottom-sheet/testing/module-mock")
    .QueuedBottomSheet,
}));

const useSession = jest.mocked(useDeviceOnboardingSession);

function session(state: string): DeviceOnboardingSession {
  return {
    status: "running",
    device: null,
    liveDevice: {
      deviceId: "device-id",
      deviceName: "Ledger Stax",
      modelId: DeviceModelId.stax,
      wired: false,
    },
    state,
    context: { checksPaused: false } as DeviceOnboardingSession["context"],
    snapshot: null,
    exit: null,
    sendableEvents: [],
    error: null,
    connect: jest.fn(),
    adopt: jest.fn(),
    discard: jest.fn(),
    send: jest.fn(),
    reset: jest.fn(),
    reconnectAfterUpdate: jest.fn(),
    abortFirmwareReconnect: jest.fn(),
    actorRef: { current: null },
    portsRef: { current: null },
  };
}

function renderWaiting() {
  const abortFirmwareReconnect = jest.fn();
  useSession.mockReturnValue({
    ...session("awaitingSessionAfterFirmwareUpdate"),
    context: {
      checksPaused: false,
      onboardedOnEntry: true,
      returningFromFirmwareUpdate: true,
    } as DeviceOnboardingSession["context"],
    abortFirmwareReconnect,
  });
  return { ...render(<DeviceOnboardingFunnel />), abortFirmwareReconnect };
}

const continueSheet = "device-onboarding-continue-on-device";

function reconnectBusyDevice() {
  useSession.mockReturnValue(session("awaitingSession"));
  const view = render(<DeviceOnboardingFunnel />);
  useSession.mockReturnValue(session("readingState"));
  view.rerender(<DeviceOnboardingFunnel />);
  const background = screen.getByTestId(checksTestIds.screen);

  const send = jest.fn(() => true);
  useSession.mockReturnValue({ ...session("deviceBusy"), send });
  view.rerender(<DeviceOnboardingFunnel />);
  return { ...view, send, background };
}

const unlockTitle = i18n.t("deviceIntentExecutor.genericStates.unlockDevice.title", {
  productName: "Ledger Stax",
});
const checksDescription = i18n.t("deviceOnboarding.checks.idle.description");

describe("DeviceOnboardingFunnel", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("should open the unlock sheet over the current screen without a close action", () => {
    useSession.mockReturnValue(session("awaitingStart"));
    const view = render(<DeviceOnboardingFunnel />);

    expect(screen.queryByText(unlockTitle)).toBeNull();
    expect(screen.getByText(checksDescription)).toBeVisible();

    useSession.mockReturnValue(session("deviceLocked"));
    view.rerender(<DeviceOnboardingFunnel />);

    expect(screen.getByText(unlockTitle)).toBeVisible();
    expect(screen.getByText(checksDescription)).toBeVisible();
    expect(screen.queryByTestId(`${funnelTestIds.unlockSheet}-header-close`)).toBeNull();
    expect(screen.queryByTestId(`${funnelTestIds.unlockSheet}-dismiss`)).toBeNull();
    expect(screen.queryByTestId(`${funnelTestIds.unlockSheet}-backdrop`)).toBeNull();
  });

  describe("when the device reconnects with a pending request", () => {
    it("should keep the same screen mounted while waiting for the device and resuming checks", () => {
      const { rerender, background } = reconnectBusyDevice();
      const prompt = screen.getByTestId(continueSheet);
      expect(prompt).toHaveProp("accessibilityState", { expanded: true });
      expect(within(prompt).getByText("Continue on your Ledger Stax")).toBeVisible();
      expect(screen.getByTestId(checksTestIds.allowSheet)).toHaveProp("accessibilityState", {
        expanded: false,
      });
      expect(screen.queryByTestId(funnelTestIds.unlockSheet)).toBeNull();
      expect(screen.getByTestId(checksTestIds.screen)).toBe(background);

      useSession.mockReturnValue(session("awaitingStart"));
      rerender(<DeviceOnboardingFunnel />);
      expect(screen.queryByTestId(continueSheet)).toBeNull();
      expect(screen.getByTestId(checksTestIds.screen)).toBe(background);
      expect(screen.getByTestId(checksTestIds.allowSheet)).toHaveProp("accessibilityState", {
        expanded: false,
      });
      expect(screen.getByText(checksDescription)).toBeVisible();
    });

    it("should replace the busy prompt with the PIN prompt if the device locks before the first read", () => {
      const { rerender, background } = reconnectBusyDevice();
      useSession.mockReturnValue(session("deviceLocked"));
      rerender(<DeviceOnboardingFunnel />);

      expect(screen.queryByTestId(continueSheet)).toBeNull();
      expect(screen.getByText(unlockTitle)).toBeVisible();
      expect(screen.getByTestId(checksTestIds.screen)).toBe(background);

      useSession.mockReturnValue(session("readingState"));
      rerender(<DeviceOnboardingFunnel />);
      expect(screen.queryByTestId(funnelTestIds.unlockSheet)).toBeNull();
      expect(screen.queryByTestId(continueSheet)).toBeNull();
      expect(screen.getByTestId(checksTestIds.screen)).toBe(background);
    });

    it("should quit onboarding when the user closes the prompt", async () => {
      const { user, send } = reconnectBusyDevice();
      await user.press(screen.getByTestId(`${continueSheet}-header-close`));
      expect(send).toHaveBeenCalledTimes(1);
      expect(send).toHaveBeenCalledWith({ type: "QUIT" });
    });
  });

  describe("when the updated device takes long to come back", () => {
    it("should keep the checks up without a sheet at first", () => {
      renderWaiting();
      act(() => jest.advanceTimersByTime(powerOnAfterUpdateDelayMs - 1));

      expect(screen.getByTestId(checksTestIds.quit)).toBeVisible();
      expect(screen.queryByTestId(funnelTestIds.powerOnSheet)).toBeNull();
      expect(screen.queryByText("Connection failed")).toBeNull();
    });

    it("should ask to power on after 20 seconds and let the user quit", async () => {
      const { user, abortFirmwareReconnect } = renderWaiting();
      act(() => jest.advanceTimersByTime(powerOnAfterUpdateDelayMs));

      expect(screen.getByText("Power on and unlock your Ledger Stax")).toBeVisible();

      await user.press(screen.getByTestId(`${funnelTestIds.powerOnSheet}-header-close`));

      expect(abortFirmwareReconnect).toHaveBeenCalledTimes(1);
    });
  });

  it("should offer to try again over the checks when returning from an OS update fails", async () => {
    const connect = jest.fn();
    useSession.mockReturnValue({
      ...session("awaitingSessionAfterFirmwareUpdate"),
      context: {
        checksPaused: false,
        onboardedOnEntry: true,
        returningFromFirmwareUpdate: true,
      } as DeviceOnboardingSession["context"],
      error: "Unable to reconnect to the device",
      connect,
    });
    const { user } = render(<DeviceOnboardingFunnel />);

    expect(screen.getByText("Couldn't connect to Ledger Stax")).toBeVisible();
    expect(screen.queryByText("Connection failed")).toBeNull();
    expect(screen.queryByTestId(funnelTestIds.powerOnSheet)).toBeNull();

    await user.press(screen.getByTestId("device-onboarding-reconnect-retry"));

    expect(connect).toHaveBeenCalledTimes(1);
  });

  it("should quit from the close of the try again sheet instead of hiding it", async () => {
    const abortFirmwareReconnect = jest.fn();
    useSession.mockReturnValue({
      ...session("awaitingSessionAfterFirmwareUpdate"),
      context: {
        checksPaused: false,
        onboardedOnEntry: true,
        returningFromFirmwareUpdate: true,
      } as DeviceOnboardingSession["context"],
      error: "bluetooth-disabled-promptable",
      abortFirmwareReconnect,
    });
    const { user } = render(<DeviceOnboardingFunnel />);

    await user.press(screen.getByTestId("device-onboarding-reconnect-failed-sheet-header-close"));

    expect(abortFirmwareReconnect).toHaveBeenCalledTimes(1);
  });

  it("should let the user retry after closing a failed reconnect during unseeded OS update recovery", async () => {
    const reading = {
      ...session("readingState"),
      context: {
        checksPaused: false,
        onboardedOnEntry: false,
        returningFromFirmwareUpdate: true,
        currentSetupStep: null,
      } as DeviceOnboardingSession["context"],
    };
    useSession.mockReturnValue(reading);
    const { user, rerender } = render(<DeviceOnboardingFunnel />);

    useSession.mockReturnValue({
      ...reading,
      state: "awaitingSession",
      error: "Unable to reconnect to the device",
    });
    rerender(<DeviceOnboardingFunnel />);
    expect(reading.connect).toHaveBeenCalledTimes(1);
    await user.press(screen.getByTestId(`${reconnectSheetTestIds.failed}-header-close`));

    expect(screen.getByTestId(quitConfirmationTestIds.sheet)).toHaveProp("accessibilityState", {
      expanded: true,
    });
    expect(screen.getByText(/restart from Genuine & OS check/)).toBeVisible();
    await user.press(screen.getByRole("button", { name: "Continue setup" }));

    expect(screen.getByTestId(stageTitleTestId("checks"))).toBeVisible();
    expect(screen.getByTestId(reconnectSheetTestIds.failed)).toHaveProp("accessibilityState", {
      expanded: true,
    });
    await user.press(screen.getByTestId(reconnectSheetTestIds.retry));
    expect(reading.connect).toHaveBeenCalledTimes(2);
    expect(reading.connect).toHaveBeenLastCalledWith(reading.liveDevice?.deviceId);
    expect(reading.send).not.toHaveBeenCalledWith({ type: "QUIT" });
  });

  describe("when the device switches off during checks", () => {
    function renderSwitchedOff(initialState: string, context?: DeviceOnboardingSession["context"]) {
      const send = jest.fn();
      useSession.mockReturnValue({
        ...session(initialState),
        ...(context ? { context } : {}),
      });
      const view = render(<DeviceOnboardingFunnel />);

      useSession.mockReturnValue({
        ...session("awaitingSession"),
        ...(context ? { context } : {}),
        send,
      });
      view.rerender(<DeviceOnboardingFunnel />);

      return { ...view, send };
    }

    it("should ask to power on instead of showing the connection failure", () => {
      renderSwitchedOff("checks.genuineCheck.running");

      expect(screen.getByText("Power on and unlock your Ledger Stax")).toBeVisible();
      expect(screen.queryByText("Connection failed")).toBeNull();
      expect(screen.getByTestId(funnelTestIds.powerOnSheet)).toBeVisible();
      expect(screen.queryByTestId(funnelTestIds.unlockSheet)).toBeNull();
    });

    it("should let the user quit from the power on sheet", async () => {
      const { user, send } = renderSwitchedOff("checks.genuineCheck.running");

      await user.press(screen.getByTestId(`${funnelTestIds.powerOnSheet}-header-close`));

      expect(send).toHaveBeenCalledWith({ type: "QUIT" });
    });

    it("should let the user quit from the header while a firmware offer is hidden", async () => {
      const { user, send } = renderSwitchedOff("checks.firmwareUpdateOffered", {
        firmwareVersion: "1.0.0",
        availableFirmwareVersion: "1.1.0",
        checksPaused: false,
      } as DeviceOnboardingSession["context"]);

      await user.press(screen.getByTestId(checksTestIds.quit));

      expect(send).toHaveBeenCalledWith({ type: "QUIT" });
    });
  });
});
