import React from "react";
import { Route, Routes, useLocation } from "react-router";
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
import { render, screen, withFlagOverrides } from "tests/testSetup";
import DeviceOnboardingConnect from "./index";

jest.mock("@shared/lottie/web", () => ({
  Lottie: () => <div data-testid="lottie" />,
}));

const mockDmk = {
  listConnectedDevices: () => [],
  getConnectedDevice: () => undefined,
  getDeviceSessionState: () => ({ subscribe: () => ({ unsubscribe: () => undefined }) }),
  disconnect: () => Promise.resolve(),
};

jest.mock("@ledgerhq/live-dmk-desktop", () => ({
  ...jest.requireActual("@ledgerhq/live-dmk-desktop"),
  connectNewDevice: jest.fn(),
  useDeviceManagementKit: () => mockDmk,
  getDeviceManagementKit: () => mockDmk,
}));

const DEVICE_ONBOARDING_ON = withFlagOverrides({
  deviceOnboarding: { enabled: true, params: { connectUnseededDevice: true } },
});

function SelectDeviceProbe() {
  const { state } = useLocation();
  return <p data-testid="select-device">{JSON.stringify(state)}</p>;
}

function renderConnect(initialState = DEVICE_ONBOARDING_ON) {
  const states = new Subject<ConnectNewDeviceUIState>();
  jest.mocked(connectNewDevice).mockReturnValue(states);
  const view = render(
    <Routes>
      <Route path="/onboarding/device-onboarding" element={<DeviceOnboardingConnect />} />
      <Route path="/onboarding/select-device" element={<SelectDeviceProbe />} />
      <Route path="/onboarding/welcome" element={<p data-testid="welcome" />} />
    </Routes>,
    { initialRoute: "/onboarding/device-onboarding", initialState },
  );
  const emit = (state: ConnectNewDeviceUIState) => act(() => states.next(state));
  return { ...view, emit };
}

const input = (): ConnectNewDeviceInput => jest.mocked(connectNewDevice).mock.calls[0][0];

const connectedStax = {
  transport: "WEB-HID" as TransportIdentifier,
  deviceModelId: DeviceModelId.stax,
  modelId: DeviceModelId.stax,
  id: "stax-id",
  name: "Stax 1A2B",
};

describe("DeviceOnboardingConnect", () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  it("should keep the old device selection when the flag is off", () => {
    renderConnect(withFlagOverrides({ deviceOnboarding: { enabled: false } }));

    expect(screen.getByTestId("select-device")).toBeInTheDocument();
    expect(connectNewDevice).not.toHaveBeenCalled();
  });

  it("should start looking for a device when the screen opens", () => {
    renderConnect();

    expect(screen.getByTestId("device-onboarding-connect")).toBeVisible();
    expect(connectNewDevice).toHaveBeenCalledWith(expect.objectContaining({ autoConnect: true }));
  });

  it("should open the device selection in missing device mode from I don't see my device", async () => {
    const { user, emit } = renderConnect();
    emit({
      type: ConnectNewDeviceUIStateTypes.Discovering,
      devices: [],
      scanningTransports: [],
      showDeviceNotFound: true,
    });

    await user.click(screen.getByRole("button", { name: "I don’t see my device" }));

    expect(screen.getByTestId("select-device")).toHaveTextContent('{"missingDevice":true}');
  });

  it("should leave the connect step when the user closes an unknown error", async () => {
    const { user, emit } = renderConnect();
    emit({ type: ConnectNewDeviceUIStateTypes.UnknownError, error: new Error("boom") });

    await user.click(screen.getByRole("button", { name: "Close" }));

    expect(screen.getByTestId("welcome")).toBeInTheDocument();
  });

  it("should go on with the funnel on the connected device", async () => {
    renderConnect();

    act(() =>
      input().onConnected({
        dmk: mockDmk,
        sessionId: "session-1",
        connectedDevice: connectedStax,
        compatDeviceId: "stax-id",
        compatDeviceName: "Stax 1A2B",
        compatDeviceWired: true,
      } as unknown as DeviceConnectionResult),
    );

    expect(await screen.findByTestId("device-onboarding-qa-status")).toBeVisible();
    expect(screen.queryByTestId("device-onboarding-connect")).not.toBeInTheDocument();
  });
});
