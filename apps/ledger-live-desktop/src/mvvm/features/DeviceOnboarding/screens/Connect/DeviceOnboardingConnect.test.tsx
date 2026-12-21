import React from "react";
import { Navigate, Route, Routes, useLocation, useNavigate } from "react-router";
import type { TransportIdentifier } from "@ledgerhq/device-management-kit";
import {
  connectNewDevice,
  ConnectNewDeviceUIStateTypes,
  type ConnectNewDeviceInput,
  type ConnectNewDeviceUIState,
} from "@ledgerhq/live-dmk-desktop";
import type { DeviceConnectionResult } from "@ledgerhq/live-dmk-shared";
import { DeviceModelId } from "@ledgerhq/types-devices";
import { act } from "@testing-library/react";
import { Subject } from "rxjs";
import { render, renderHook, screen, waitFor, withFlagOverrides } from "tests/testSetup";
import { useDeviceOnboardingRun } from "@features/platform-device-onboarding";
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

const mockDmk = {
  listConnectedDevices: jest.fn((): { sessionId: string }[] => []),
  getConnectedDevice: jest.fn(() => connectedStax),
  getDeviceSessionState: () => ({ subscribe: () => ({ unsubscribe: () => undefined }) }),
  disconnect: jest.fn(() => Promise.resolve()),
};

jest.mock("@ledgerhq/live-dmk-desktop", () => ({
  ...jest.requireActual("@ledgerhq/live-dmk-desktop"),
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
  return { ...view, states, emit };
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

  it("should hand the connection to the funnel in the same render as the done state", async () => {
    const { states, emit } = renderConnect();
    emit({ type: ConnectNewDeviceUIStateTypes.Connecting, device: connectedStax });
    const observer = new MutationObserver(() => undefined);
    observer.observe(document.body, { childList: true, subtree: true });

    act(() => {
      states.next({ type: ConnectNewDeviceUIStateTypes.Done, device: connectedStax });
      input().onConnected(connection("session-1"));
    });
    const addedText = observer
      .takeRecords()
      .flatMap(record => Array.from(record.addedNodes))
      .map(node => node.textContent ?? "");
    observer.disconnect();

    expect(addedText.some(text => text.includes("Connected to"))).toBe(false);
    expect(await screen.findByTestId("device-onboarding-flow-host")).toBeVisible();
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

    expect(await screen.findByTestId("device-onboarding-flow-host")).toBeVisible();
    expect(screen.queryByTestId("device-onboarding-connect")).not.toBeInTheDocument();
    expect(screen.queryByTestId("device-onboarding-qa-status")).not.toBeInTheDocument();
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
    mockDmk.listConnectedDevices.mockReturnValue([{ sessionId: "session-1" }]);

    act(() => result.current.funnel?.onRetry());
    await waitFor(() => expect(mockDmk.disconnect).toHaveBeenCalled());
    mockDmk.disconnect.mockClear();
    act(() => result.current.onConnected(connection("session-1")));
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
