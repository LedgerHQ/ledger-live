import React from "react";
import { Navigate, Route, Routes, useLocation, useNavigate } from "react-router";
import {
  AlreadySendingApduError,
  CommandResultFactory,
  DeviceStatus,
  type TransportIdentifier,
} from "@ledgerhq/device-management-kit";
import {
  connectDevice,
  connectNewDevice,
  ConnectNewDeviceUIStateTypes,
  type ConnectNewDeviceInput,
  type ConnectNewDeviceUIState,
} from "@ledgerhq/live-dmk-desktop";
import type { DeviceConnectionResult } from "@ledgerhq/live-dmk-shared";
import { DeviceModelId } from "@ledgerhq/types-devices";
import { act } from "@testing-library/react";
import { NEVER, Subject } from "rxjs";
import { render, renderHook, screen, waitFor, withFlagOverrides } from "tests/testSetup";
import { useDeviceOnboardingRun } from "@features/platform-device-onboarding";
import {
  createFakeOnboardingDmk,
  createOsVersionResponse,
  createSessionStream,
} from "@features/platform-device-onboarding/testing";
import DeviceOnboardingSelectDevice from "../SelectDevice";
import DeviceOnboardingConnect from "./index";
import { useDeviceOnboardingConnectViewModel } from "./useDeviceOnboardingConnectViewModel";

jest.mock("@shared/lottie/web", () => ({
  Lottie: () => <div data-testid="lottie" />,
}));

jest.mock("@features/platform-device-onboarding", () => {
  const actual = jest.requireActual("@features/platform-device-onboarding");
  return { ...actual, useDeviceOnboardingRun: jest.fn(actual.useDeviceOnboardingRun) };
});

const connectedStax = {
  transport: "WEB-HID" as TransportIdentifier,
  deviceModelId: DeviceModelId.stax,
  modelId: DeviceModelId.stax,
  id: "stax-id",
  name: "Stax 1A2B",
};

const connectedOutdatedNanoX = {
  ...connectedStax,
  deviceModelId: DeviceModelId.nanoX,
  modelId: DeviceModelId.nanoX,
};

const session = createSessionStream();
const mockDmk = {
  listConnectedDevices: jest.fn((): { sessionId: string }[] => []),
  getConnectedDevice: jest.fn(() => connectedStax),
  sendCommand: jest.fn(),
  getDeviceSessionState: () => session.events,
  disconnect: jest.fn(() => Promise.resolve()),
};

jest.mock("@ledgerhq/live-dmk-desktop", () => ({
  ...jest.requireActual("@ledgerhq/live-dmk-desktop"),
  connectDevice: jest.fn(),
  connectNewDevice: jest.fn(),
  useDeviceManagementKit: () => mockDmk,
  getDeviceManagementKit: () => mockDmk,
}));

const DEVICE_ONBOARDING_ON = withFlagOverrides({
  deviceOnboarding: { enabled: true, params: { connectSeededDevice: true } },
});

function LocationStateProbe({ testId }: Readonly<{ testId: string }>) {
  const { state } = useLocation();
  return <p data-testid={testId}>{JSON.stringify(state)}</p>;
}

function SelectDeviceProbe() {
  const { state } = useLocation();
  return <p data-testid="select-device">{JSON.stringify(state)}</p>;
}

function renderConnect(initialState = DEVICE_ONBOARDING_ON, entryState: unknown = null) {
  const states = new Subject<ConnectNewDeviceUIState>();
  jest.mocked(connectNewDevice).mockReturnValue(states);
  const view = render(
    <Routes>
      <Route
        path="/start"
        element={<Navigate to="/onboarding/device-onboarding" state={entryState} replace />}
      />
      <Route path="/onboarding/device-onboarding" element={<DeviceOnboardingConnect />} />
      <Route path="/onboarding/select-device" element={<SelectDeviceProbe />} />
      <Route path="/onboarding/welcome" element={<p data-testid="welcome" />} />
      <Route path="/" element={<p data-testid="home" />} />
      <Route
        path="/onboarding/device-onboarding/select-device"
        element={<LocationStateProbe testId="device-group-selection" />}
      />
    </Routes>,
    { initialRoute: "/start", initialState },
  );
  const emit = (state: ConnectNewDeviceUIState) => act(() => states.next(state));
  return { ...view, emit };
}

const connection = (sessionId: string) =>
  ({
    dmk: mockDmk,
    sessionId,
    connectedDevice: connectedStax,
    compatDeviceId: "stax-id",
    compatDeviceName: "Stax 1A2B",
    compatDeviceWired: true,
  }) as unknown as DeviceConnectionResult;

function WelcomeProbe() {
  const navigate = useNavigate();
  return (
    <button type="button" onClick={() => navigate("/onboarding/device-onboarding")}>
      Get started
    </button>
  );
}

const input = (): ConnectNewDeviceInput => jest.mocked(connectNewDevice).mock.calls[0][0];

describe("DeviceOnboardingConnect", () => {
  beforeEach(() => {
    const data = createOsVersionResponse({ isOnboarded: true });
    const fake = createFakeOnboardingDmk({ osVersion: [CommandResultFactory({ data })] });
    mockDmk.sendCommand.mockImplementation(fake.sendCommand);
  });

  afterEach(() => {
    jest.clearAllMocks();
    mockDmk.listConnectedDevices.mockReturnValue([]);
  });

  it.each([
    ["the flag is off", { enabled: false }],
    [
      "both device kinds are off",
      { enabled: true, params: { connectSeededDevice: false, connectUnseededDevice: false } },
    ],
  ])("should keep the old device selection when %s", (_, deviceOnboarding) => {
    renderConnect(withFlagOverrides({ deviceOnboarding }));

    expect(screen.getByTestId("select-device")).toBeInTheDocument();
    expect(connectNewDevice).not.toHaveBeenCalled();
  });

  it("should open the connect screen when only unseeded devices are on", () => {
    renderConnect(
      withFlagOverrides({
        deviceOnboarding: {
          enabled: true,
          params: { connectSeededDevice: false, connectUnseededDevice: true },
        },
      }),
    );

    expect(screen.getByTestId("device-onboarding-connect")).toBeVisible();
    expect(connectNewDevice).toHaveBeenCalled();
  });

  it("should start looking for a device when the screen opens", () => {
    renderConnect();

    expect(screen.getByTestId("device-onboarding-connect")).toBeVisible();
    expect(connectNewDevice).toHaveBeenCalledWith(expect.objectContaining({ autoConnect: true }));
  });

  it("should skip the connected view when the device connects", () => {
    renderConnect();

    expect(connectNewDevice).toHaveBeenCalledWith(expect.objectContaining({ successDelay: 0 }));
  });

  it("should open the device group selection from I don't see my device", async () => {
    const { user, emit } = renderConnect();
    emit({
      type: ConnectNewDeviceUIStateTypes.Discovering,
      devices: [],
      scanningTransports: [],
      showDeviceNotFound: true,
    });

    await user.click(screen.getByRole("button", { name: "I don’t see my device" }));

    expect(screen.getByTestId("device-group-selection")).toBeInTheDocument();
  });

  it("should keep the quick action origin on the device list", async () => {
    const { user, emit } = renderConnect(DEVICE_ONBOARDING_ON, { fromQuickAction: true });
    emit({
      type: ConnectNewDeviceUIStateTypes.Discovering,
      devices: [],
      scanningTransports: [],
      showDeviceNotFound: true,
    });

    await user.click(screen.getByRole("button", { name: "I don’t see my device" }));

    expect(screen.getByTestId("device-group-selection")).toHaveTextContent(
      '{"fromQuickAction":true}',
    );
  });

  it("should leave the connect step when the user closes an unknown error", async () => {
    const { user, emit } = renderConnect();
    emit({ type: ConnectNewDeviceUIStateTypes.UnknownError, error: new Error("boom") });

    await user.click(screen.getByRole("button", { name: "Close" }));

    expect(screen.getByTestId("welcome")).toBeInTheDocument();
  });

  it("should go back to the welcome screen from the back button", async () => {
    const { user } = renderConnect();

    await user.click(screen.getByRole("button", { name: "Back" }));

    expect(screen.getByTestId("welcome")).toBeInTheDocument();
  });

  it("should go home from the back button with no history when the onboarding is done", async () => {
    const { user } = renderConnect({
      ...DEVICE_ONBOARDING_ON,
      settings: { ...DEVICE_ONBOARDING_ON.settings, hasCompletedOnboarding: true },
    });

    await user.click(screen.getByRole("button", { name: "Back" }));

    expect(screen.getByTestId("home")).toBeInTheDocument();
  });

  it("should leave to the home screen from the close button when the onboarding is done", async () => {
    const { user } = renderConnect({
      ...DEVICE_ONBOARDING_ON,
      settings: { ...DEVICE_ONBOARDING_ON.settings, hasCompletedOnboarding: true },
    });

    await user.click(screen.getByRole("button", { name: "Close" }));

    expect(screen.getByTestId("home")).toBeInTheDocument();
  });

  it("should go on with the funnel on the connected device", async () => {
    renderConnect();

    act(() => input().onConnected(connection("session-1")));

    expect(screen.getByTestId("device-onboarding-connect")).toBeVisible();
    expect(await screen.findByTestId("device-onboarding-flow-host")).toBeVisible();
    expect(screen.queryByTestId("device-onboarding-connect")).not.toBeInTheDocument();
    expect(screen.queryByTestId("device-onboarding-qa-status")).not.toBeInTheDocument();
    expect(await screen.findByTestId("device-onboarding-checks")).toBeVisible();
  });

  it("should keep the connect screen up until the old onboarding takes over an outdated Ledger", async () => {
    mockDmk.getConnectedDevice.mockReturnValue(connectedOutdatedNanoX);
    const data = createOsVersionResponse({ isOnboarded: false, seVersion: "2.1.0" });
    const fake = createFakeOnboardingDmk({ osVersion: [CommandResultFactory({ data })] });
    mockDmk.sendCommand.mockImplementation(fake.sendCommand);
    const { emit } = renderConnect(
      withFlagOverrides({
        deviceOnboarding: { enabled: true, params: { connectUnseededDevice: true } },
      }),
    );

    act(() => {
      emit({ type: ConnectNewDeviceUIStateTypes.Done, device: connectedOutdatedNanoX });
      input().onConnected(connection("outdated-session"));
    });

    expect(screen.getByTestId("connect-new-device-connecting")).toBeVisible();
    expect(screen.queryByTestId("device-onboarding-flow-host")).not.toBeInTheDocument();
    expect(await screen.findByTestId("select-device")).toBeVisible();
    mockDmk.getConnectedDevice.mockReturnValue(connectedStax);
  });

  it("should release the session when the connect screen is closed during the first read", async () => {
    mockDmk.sendCommand.mockReturnValue(new Promise(() => undefined));
    const { user } = renderConnect();
    act(() => input().onConnected(connection("slow-session")));
    await waitFor(() => expect(session.watched).toBe(true));

    await user.click(screen.getByRole("button", { name: "Close" }));

    expect(screen.getByTestId("welcome")).toBeVisible();
    await waitFor(() =>
      expect(mockDmk.disconnect).toHaveBeenCalledWith({ sessionId: "slow-session" }),
    );
  });

  it.each([
    { isOnboarded: true, nextScreen: "device-onboarding-checks" },
    { isOnboarded: false, nextScreen: "device-onboarding-karaoke" },
  ])(
    "should keep the same funnel from the busy prompt to $nextScreen",
    async ({ isOnboarded, nextScreen }) => {
      const data = createOsVersionResponse({ isOnboarded });
      const fake = createFakeOnboardingDmk({
        osVersion: [{ throws: new AlreadySendingApduError() }, CommandResultFactory({ data })],
      });
      mockDmk.sendCommand.mockImplementation(fake.sendCommand);
      const { emit } = renderConnect({
        ...withFlagOverrides({
          deviceOnboarding: {
            enabled: true,
            params: { connectSeededDevice: true, connectUnseededDevice: true },
          },
        }),
        settingsLanguage: { language: "ja" },
      });

      act(() => {
        emit({ type: ConnectNewDeviceUIStateTypes.Done, device: connectedStax });
        input().onConnected(connection("busy-session"));
      });
      expect(screen.getByTestId("device-onboarding-connect")).toBeVisible();
      expect(screen.queryByTestId("connect-new-device-connected")).toBeNull();
      expect(await screen.findByLabelText("Continue on your Ledger Stax")).toBeVisible();
      const host = screen.getByTestId("device-onboarding-flow-host");
      expect(screen.queryByTestId("device-onboarding-connect")).toBeNull();
      expect(screen.queryByTestId(nextScreen)).toBeNull();

      expect(await screen.findByTestId(nextScreen, {}, { timeout: 3000 })).toBeVisible();
      expect(screen.getByTestId("device-onboarding-flow-host")).toBe(host);
      expect(screen.queryByLabelText("Continue on your Ledger Stax")).toBeNull();
      expect(connectNewDevice).toHaveBeenCalledTimes(1);
    },
  );

  it("should open the funnel when the device locks before the first read completes", async () => {
    mockDmk.sendCommand
      .mockReturnValueOnce(new Promise(() => undefined))
      .mockRejectedValueOnce(new Error("locked"));
    renderConnect();
    act(() => input().onConnected(connection("locked-session")));
    await waitFor(() => expect(session.watched).toBe(true));

    act(() => session.set(DeviceStatus.LOCKED));
    expect(await screen.findByTestId("device-onboarding-unlock-sheet")).toBeVisible();
    const host = screen.getByTestId("device-onboarding-flow-host");

    act(() => session.set(DeviceStatus.CONNECTED));
    expect(await screen.findByTestId("device-onboarding-checks")).toBeVisible();
    expect(screen.getByTestId("device-onboarding-flow-host")).toBe(host);
    expect(screen.queryByTestId("device-onboarding-unlock-sheet")).toBeNull();
  });

  it("should reconnect to the same Ledger if it disconnects during the initial PIN prompt", async () => {
    jest.mocked(connectDevice).mockReturnValueOnce(NEVER);
    mockDmk.sendCommand
      .mockRejectedValueOnce(new AlreadySendingApduError())
      .mockRejectedValueOnce(new Error("locked"));
    renderConnect();
    act(() => input().onConnected(connection("busy-session")));
    expect(await screen.findByLabelText("Continue on your Ledger Stax")).toBeVisible();

    act(() => session.set(DeviceStatus.LOCKED));
    expect(await screen.findByTestId("device-onboarding-unlock-sheet")).toBeVisible();
    act(() => session.set(DeviceStatus.NOT_CONNECTED));

    expect(await screen.findByTestId("device-onboarding-power-on-sheet")).toBeVisible();
    expect(connectDevice).toHaveBeenCalledWith(
      expect.objectContaining({
        knownDevices: [expect.objectContaining({ id: connectedStax.id })],
      }),
    );
  });

  it("should close onboarding and release the session when the busy dialog is closed", async () => {
    mockDmk.sendCommand.mockRejectedValueOnce(new AlreadySendingApduError());
    const { user } = renderConnect();

    act(() => input().onConnected(connection("busy-session")));
    expect(await screen.findByLabelText("Continue on your Ledger Stax")).toBeVisible();
    await user.click(screen.getByRole("button", { name: /close/i }));

    expect(screen.getByTestId("welcome")).toBeVisible();
    await waitFor(() =>
      expect(mockDmk.disconnect).toHaveBeenCalledWith({ sessionId: "busy-session" }),
    );
  });

  it("should offer Ledger Sync after a seeded device when it is eligible", () => {
    renderHook(() => useDeviceOnboardingConnectViewModel(), {
      initialState: withFlagOverrides({
        deviceOnboarding: {
          enabled: true,
          params: { connectSeededDevice: true, offerLedgerSync: true },
        },
        lldWalletSync: { enabled: true },
      }),
    });

    expect(useDeviceOnboardingRun).toHaveBeenLastCalledWith(
      expect.objectContaining({
        flags: expect.objectContaining({ connectSeededDevice: true, offerSync: true }),
      }),
    );
  });

  it("should run the machine for unseeded devices and leave the Ledger Sync offer to the host", () => {
    renderHook(() => useDeviceOnboardingConnectViewModel(), {
      initialState: withFlagOverrides({
        deviceOnboarding: {
          enabled: true,
          params: {
            connectSeededDevice: false,
            connectUnseededDevice: true,
            offerLedgerSync: true,
          },
        },
      }),
    });

    expect(useDeviceOnboardingRun).toHaveBeenLastCalledWith(
      expect.objectContaining({
        flags: expect.objectContaining({ connectUnseededDevice: true, offerSync: false }),
      }),
    );
  });

  it("should still close the session of an earlier attempt after a retry", async () => {
    const { result } = renderHook(() => useDeviceOnboardingConnectViewModel(), {
      initialState: DEVICE_ONBOARDING_ON,
    });
    act(() => result.current.onConnected(connection("session-1")));
    await waitFor(() => expect(result.current.funnel).not.toBeNull());
    mockDmk.listConnectedDevices.mockReturnValue([{ sessionId: "session-1" }]);

    act(() => result.current.funnel?.onRetry());
    await waitFor(() => expect(mockDmk.disconnect).toHaveBeenCalled());
    mockDmk.disconnect.mockClear();
    act(() => result.current.onConnected(connection("session-1")));
    await waitFor(() => expect(result.current.funnel).not.toBeNull());
    act(() => result.current.funnel?.onRetry());

    await waitFor(() =>
      expect(mockDmk.disconnect).toHaveBeenCalledWith({ sessionId: "session-1" }),
    );
  });

  it("should go back to the welcome screen in two steps from the device groups", async () => {
    const states = new Subject<ConnectNewDeviceUIState>();
    jest.mocked(connectNewDevice).mockReturnValue(states);
    const { user } = render(
      <Routes>
        <Route path="/onboarding/welcome" element={<WelcomeProbe />} />
        <Route path="/onboarding/device-onboarding" element={<DeviceOnboardingConnect />} />
        <Route
          path="/onboarding/device-onboarding/select-device"
          element={<DeviceOnboardingSelectDevice />}
        />
      </Routes>,
      { initialRoute: "/onboarding/welcome", initialState: DEVICE_ONBOARDING_ON },
    );

    await user.click(screen.getByRole("button", { name: "Get started" }));
    act(() =>
      states.next({
        type: ConnectNewDeviceUIStateTypes.Discovering,
        devices: [],
        scanningTransports: [],
        showDeviceNotFound: true,
      }),
    );
    await user.click(screen.getByRole("button", { name: "I don’t see my device" }));
    await user.click(screen.getByRole("button", { name: "Back" }));
    expect(screen.getByTestId("device-onboarding-connect")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Back" }));
    expect(screen.getByRole("button", { name: "Get started" })).toBeInTheDocument();
  });
});
