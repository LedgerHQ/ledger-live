import React from "react";
import type { TransportIdentifier } from "@ledgerhq/device-management-kit";
import {
  BaseConnectionErrorTypes,
  BaseDiscoveryErrorTypes,
  connectNewDevice,
  ConnectNewDeviceUIStateTypes,
  type ConnectNewDeviceInput,
  type ConnectNewDeviceUIState,
} from "@ledgerhq/live-dmk-desktop";
import type { SelectableDevice } from "@ledgerhq/live-dmk-shared";
import { DeviceModelId } from "@ledgerhq/types-devices";
import { track } from "@shared/analytics";
import { act } from "@testing-library/react";
import { Subject } from "rxjs";
import { render, screen } from "tests/testSetup";

import { ConnectNewDevice } from "./index";

jest.mock("@shared/lottie/web", () => ({
  Lottie: ({ testID }: { testID?: string }) => <div data-testid={testID} />,
}));

const mockDmk = {};

jest.mock("@ledgerhq/live-dmk-desktop", () => ({
  ...jest.requireActual("@ledgerhq/live-dmk-desktop"),
  connectNewDevice: jest.fn(),
  useDeviceManagementKit: () => mockDmk,
}));

const device = {
  transport: "WEB-HID" as TransportIdentifier,
  deviceModelId: DeviceModelId.stax,
  id: "stax-id",
  name: "Stax 1A2B",
};

const connectionResult = {
  sessionId: "session-id",
  connectedDevice: {
    id: "stax-id",
    modelId: "stax",
    name: "Stax 1A2B",
    type: "USB",
    transport: "WEB-HID",
  },
} as unknown as Parameters<ConnectNewDeviceInput["onConnected"]>[0];

const selectableDevice = (id: string, name: string): SelectableDevice => ({
  key: id,
  device: { ...device, id, name },
  isAvailable: true,
  onSelect: jest.fn(),
});

const setupTest = (delays?: React.ComponentProps<typeof ConnectNewDevice>["delays"]) => {
  const states = new Subject<ConnectNewDeviceUIState>();
  jest.mocked(connectNewDevice).mockReturnValue(states);
  const onConnected = jest.fn();
  const onClose = jest.fn();
  const view = render(
    <ConnectNewDevice
      sourceFlow="onboarding"
      onConnected={onConnected}
      onClose={onClose}
      delays={delays}
    />,
  );
  const input = (): ConnectNewDeviceInput => jest.mocked(connectNewDevice).mock.calls[0][0];
  const emit = (state: ConnectNewDeviceUIState) => act(() => states.next(state));

  return { ...view, emit, input, onConnected, onClose };
};

describe("ConnectNewDevice", () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  it("GIVEN the component mounts WHEN the flow starts THEN it should auto-connect, without the mock server by default", () => {
    // WHEN
    const { input } = setupTest();

    // THEN
    expect(input()).toEqual(
      expect.objectContaining({ autoConnect: true, isMockServerEnabled: false }),
    );
    expect(screen.getByTestId("connect-new-device-discovering")).toBeInTheDocument();
  });

  it("GIVEN two available devices WHEN the flow lists them THEN it should show both", () => {
    // GIVEN
    const { emit } = setupTest();

    // WHEN
    emit({
      type: ConnectNewDeviceUIStateTypes.Discovering,
      devices: [selectableDevice("first", "Stax 1A2B"), selectableDevice("second", "Stax 3C4D")],
      scanningTransports: [device.transport],
      showDeviceNotFound: false,
    });

    // THEN
    expect(screen.getByText("Stax 1A2B")).toBeVisible();
    expect(screen.getByText("Stax 3C4D")).toBeVisible();
  });

  it("GIVEN a connection WHEN it succeeds and the flow is done THEN it should keep the success view and call onConnected once", () => {
    // GIVEN
    const { emit, input, onConnected } = setupTest();
    emit({ type: ConnectNewDeviceUIStateTypes.Connecting, device });
    expect(screen.getByText("Connecting...")).toBeVisible();

    // WHEN
    emit({ type: ConnectNewDeviceUIStateTypes.Connected, device });
    emit({ type: ConnectNewDeviceUIStateTypes.Done, device });
    input().onConnected(connectionResult);

    // THEN
    expect(screen.getByText("Connected to Ledger Stax")).toBeVisible();
    expect(onConnected).toHaveBeenCalledTimes(1);
    expect(onConnected).toHaveBeenCalledWith(connectionResult);
  });

  it("GIVEN no success delay WHEN the flow is done THEN it should keep the connecting view", () => {
    // GIVEN
    const { emit } = setupTest({ success: 0 });
    emit({ type: ConnectNewDeviceUIStateTypes.Connecting, device });

    // WHEN
    emit({ type: ConnectNewDeviceUIStateTypes.Done, device });

    // THEN
    expect(screen.getByText("Connecting...")).toBeVisible();
    expect(screen.queryByText("Connected to Ledger Stax")).not.toBeInTheDocument();
  });

  it("GIVEN a connection WHEN the caller leaves in onConnected THEN it should not send deviceflow_aborted", () => {
    // GIVEN
    const { emit, input, onConnected, unmount } = setupTest();
    emit({ type: ConnectNewDeviceUIStateTypes.Connecting, device });
    onConnected.mockImplementation(() => unmount());

    // WHEN
    act(() => input().onConnected(connectionResult));

    // THEN
    expect(onConnected).toHaveBeenCalledTimes(1);
    expect(jest.mocked(track).mock.calls.filter(([name]) => name === "deviceflow_aborted")).toEqual(
      [],
    );
  });

  it("GIVEN a device whose model is not known WHEN the flow is done THEN it should send device_connected with isNewDevice true", () => {
    // GIVEN
    const { input } = setupTest();

    // WHEN
    input().onConnected(connectionResult);

    // THEN
    expect(
      jest.mocked(track).mock.calls.filter(([eventName]) => eventName === "device_connected"),
    ).toEqual([
      [
        "device_connected",
        {
          sourceFlow: "onboarding",
          deviceUxV2: true,
          isNewDevice: true,
          modelId: DeviceModelId.stax,
          transport: "usb",
          matchedDevice: DeviceModelId.stax,
        },
      ],
    ]);
  });

  it("GIVEN a connection error WHEN the user retries THEN it should retry the connection", async () => {
    // GIVEN
    const retry = jest.fn();
    const { emit, user } = setupTest();
    emit({
      type: ConnectNewDeviceUIStateTypes.ConnectionError,
      error: { type: BaseConnectionErrorTypes.Unknown },
      device,
      retry,
      ignore: jest.fn(),
      close: jest.fn(),
    });

    // WHEN
    await user.click(screen.getByRole("button", { name: "Try again" }));

    // THEN
    expect(retry).toHaveBeenCalledTimes(1);
  });

  it("GIVEN a connection error WHEN the user closes the dialog THEN it should close the error", async () => {
    // GIVEN
    const close = jest.fn();
    const { emit, onClose, user } = setupTest();
    emit({
      type: ConnectNewDeviceUIStateTypes.ConnectionError,
      error: { type: BaseConnectionErrorTypes.Unknown },
      device,
      retry: jest.fn(),
      ignore: jest.fn(),
      close,
    });

    // WHEN
    await user.keyboard("{Escape}");

    // THEN
    expect(close).toHaveBeenCalledTimes(1);
    expect(onClose).not.toHaveBeenCalled();
  });

  it("GIVEN a discovery error WHEN the user closes the dialog THEN it should close the error", async () => {
    // GIVEN
    const close = jest.fn();
    const { emit, user } = setupTest();
    emit({
      type: ConnectNewDeviceUIStateTypes.DiscoveryError,
      error: { type: BaseDiscoveryErrorTypes.Unknown },
      ignore: jest.fn(),
      close,
    });
    expect(screen.getByText("Something went wrong")).toBeVisible();

    // WHEN
    await user.keyboard("{Escape}");

    // THEN
    expect(close).toHaveBeenCalledTimes(1);
  });

  it("GIVEN an unknown error WHEN the user clicks the dialog close button THEN it should call onClose once", async () => {
    // GIVEN
    const { emit, onClose, user } = setupTest();
    emit({ type: ConnectNewDeviceUIStateTypes.UnknownError, error: new Error("boom") });

    // WHEN
    await user.click(screen.getByRole("button", { name: "Close" }));

    // THEN
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("GIVEN the flow WHEN it calls onClose THEN it should call the caller's onClose", () => {
    // GIVEN
    const { input, onClose } = setupTest();

    // WHEN
    act(() => input().onClose());

    // THEN
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
