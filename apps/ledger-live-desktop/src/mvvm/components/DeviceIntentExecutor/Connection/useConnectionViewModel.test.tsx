import type { DeviceConnectionResult } from "@features/platform-device-intent";
import {
  BaseConnectionErrorTypes,
  connectDevice,
  ConnectDeviceUIStateTypes,
  webHidTransportIdentifier,
  type ConnectDeviceUIState,
  useDeviceManagementKit,
} from "@ledgerhq/live-dmk-desktop";
import { ledgerToDmkDeviceIdMap, type KnownDevice } from "@ledgerhq/live-dmk-shared";
import { DeviceIntentTrackingProvider } from "@ledgerhq/live-dmk-shared/react";
import { DeviceModelId } from "@ledgerhq/types-devices";
import { act, renderHook } from "@testing-library/react";
import React from "react";
import { Provider } from "react-redux";
import { MemoryRouter } from "react-router";
import { track } from "@shared/analytics";
import { getEnvDefault, setEnv } from "@shared/env";
import type { State } from "~/renderer/reducers";
import createStore, { type ReduxStore } from "~/state-manager/configureStore";

import type { DesktopDeviceConnectionParams } from "../types";
import { useConnectionViewModel } from "./useConnectionViewModel";

const mockHandleConnect = jest.fn();
const mockReportFailure = jest.fn();
const mockHandleBuyDevice = jest.fn();

jest.mock("LLD/hooks/useLazyOnboardingActions", () => ({
  useLazyOnboardingActions: () => ({
    handleConnect: mockHandleConnect,
    handleBuyDevice: mockHandleBuyDevice,
  }),
}));

jest.mock("@shared/analytics", () => ({
  ...jest.requireActual("@shared/analytics"),
  track: jest.fn(),
}));

jest.mock("@ledgerhq/live-dmk-desktop", () => {
  const actual = jest.requireActual("@ledgerhq/live-dmk-desktop");

  return {
    ...actual,
    connectDevice: jest.fn(),
    useDeviceManagementKit: jest.fn(),
  };
});

type ConnectDeviceObserver = {
  next: (state: ConnectDeviceUIState) => void;
};

const mockedUseDeviceManagementKit = jest.mocked(useDeviceManagementKit);
const mockedConnectDevice = jest.mocked(connectDevice);
const mockedTrack = jest.mocked(track);
const getConnectedDevice = jest.fn();
const mockDmk = { getConnectedDevice } as unknown as ReturnType<typeof useDeviceManagementKit>;

let connectDeviceObserver: ConnectDeviceObserver | undefined;
let mockUnsubscribe: jest.Mock;

const defaultDeviceConnectionParams: DesktopDeviceConnectionParams = {
  acceptedDeviceModelIds: [],
};

const layerABaseProperties = {
  deviceUxV2: true,
  sourceFlow: "swap",
};

function mockConnectDeviceSubscription() {
  mockUnsubscribe = jest.fn();
  mockedConnectDevice.mockReturnValue({
    subscribe: jest.fn((observer: ConnectDeviceObserver) => {
      connectDeviceObserver = observer;

      return { unsubscribe: mockUnsubscribe };
    }),
  } as unknown as ReturnType<typeof connectDevice>);
}

function renderViewModel({
  knownDevices = [],
  deviceConnectionParams = defaultDeviceConnectionParams,
  onConnected = jest.fn(),
}: {
  knownDevices?: KnownDevice[];
  deviceConnectionParams?: DesktopDeviceConnectionParams;
  onConnected?: (connectionResult: DeviceConnectionResult) => void;
} = {}) {
  const store = createStore({
    state: {
      knownDevices: { knownDevices },
    } as State,
    fetchRemoteFlags: null,
  });

  const rendered = renderHook(
    (params: DesktopDeviceConnectionParams) =>
      useConnectionViewModel({ deviceConnectionParams: params, onConnected }),
    {
      initialProps: deviceConnectionParams,
      wrapper: ({ children }) => <TestWrapper store={store}>{children}</TestWrapper>,
    },
  );

  return { ...rendered, store };
}

function TestWrapper({ children, store }: { children: React.ReactNode; store: ReduxStore }) {
  return (
    <Provider store={store}>
      <MemoryRouter>
        <DeviceIntentTrackingProvider
          value={{ sourceFlow: "swap", reportFailure: mockReportFailure }}
        >
          {children}
        </DeviceIntentTrackingProvider>
      </MemoryRouter>
    </Provider>
  );
}

function makeKnownDevice(overrides: Partial<KnownDevice> = {}): KnownDevice {
  return {
    id: "",
    name: "Known Ledger",
    deviceModelId: DeviceModelId.nanoX,
    transport: webHidTransportIdentifier,
    ...overrides,
  };
}

function makeConnectionResult(
  overrides: Partial<DeviceConnectionResult> = {},
): DeviceConnectionResult {
  const { connectedDevice: connectedDeviceOverride, ...resultOverrides } = overrides;

  return {
    compatDeviceId: "device-id",
    compatDeviceName: "Ledger Nano X",
    compatDeviceWired: true,
    dmk: mockDmk,
    sessionId: "session-id",
    connectedDevice: {
      id: "device-id",
      name: "Ledger Nano X",
      modelId: ledgerToDmkDeviceIdMap[DeviceModelId.nanoX],
      sessionId: "session-id",
      type: "USB",
      transport: webHidTransportIdentifier,
      ...connectedDeviceOverride,
    },
    ...resultOverrides,
  } as DeviceConnectionResult;
}

describe("useConnectionViewModel", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    connectDeviceObserver = undefined;
    mockUnsubscribe = jest.fn();
    mockedUseDeviceManagementKit.mockReturnValue(mockDmk);
    setEnv("MOCK_SERVER_TRANSPORT", false);
    mockConnectDeviceSubscription();
  });

  afterEach(() => {
    setEnv("MOCK_SERVER_TRANSPORT", getEnvDefault("MOCK_SERVER_TRANSPORT"));
  });

  it("GIVEN known devices WHEN rendering the view model THEN it exposes loading state and subscribes to connect device", () => {
    // GIVEN
    const knownDevices = [makeKnownDevice()];

    // WHEN
    const { result } = renderViewModel({ knownDevices });

    // THEN
    expect(result.current.state).toEqual({ type: ConnectDeviceUIStateTypes.Loading });
    expect(mockedConnectDevice).toHaveBeenCalledWith({
      knownDevices,
      acceptedDeviceModelIds: [],
      dmk: mockDmk,
      onConnected: expect.any(Function),
      isMockServerEnabled: false,
    });
  });

  describe("when a session is required", () => {
    const deviceConnectionParams = { acceptedDeviceModelIds: [], expectedSessionId: "session-id" };

    it("uses the requested session without looking for other devices", () => {
      const connection = makeConnectionResult();
      getConnectedDevice.mockReturnValueOnce(connection.connectedDevice);
      const onConnected = jest.fn();

      const { result } = renderViewModel({ deviceConnectionParams, onConnected });

      expect(getConnectedDevice).toHaveBeenCalledWith({ sessionId: "session-id" });
      expect(mockedConnectDevice).not.toHaveBeenCalled();
      expect(onConnected).toHaveBeenCalledWith(connection);
      expect(result.current.state.type).toBe(ConnectDeviceUIStateTypes.Connected);
    });

    it("calls onConnected once when the same session gets a new params object", () => {
      const connection = makeConnectionResult();
      getConnectedDevice.mockReturnValueOnce(connection.connectedDevice);
      const onConnected = jest.fn();
      const { rerender } = renderViewModel({ deviceConnectionParams, onConnected });

      rerender({ ...deviceConnectionParams });

      expect(getConnectedDevice).toHaveBeenCalledTimes(1);
      expect(onConnected).toHaveBeenCalledTimes(1);
      expect(onConnected).toHaveBeenCalledWith(connection);
    });

    it("shows an error when the offer opened without a session", () => {
      const onConnected = jest.fn();
      const { result } = renderViewModel({
        deviceConnectionParams: { ...deviceConnectionParams, expectedSessionId: null },
        onConnected,
      });

      expect(result.current.state.type).toBe(ConnectDeviceUIStateTypes.UnknownError);
      expect(getConnectedDevice).not.toHaveBeenCalled();
      expect(mockedConnectDevice).not.toHaveBeenCalled();
      expect(onConnected).not.toHaveBeenCalled();
    });

    it("reports a closed session without starting discovery", () => {
      getConnectedDevice.mockImplementationOnce(() => {
        throw new Error("Session closed");
      });
      const onConnected = jest.fn();

      const { result } = renderViewModel({ deviceConnectionParams, onConnected });

      expect(result.current.state.type).toBe(ConnectDeviceUIStateTypes.UnknownError);
      expect(mockReportFailure).toHaveBeenLastCalledWith(
        expect.objectContaining({ countsAsFailure: true }),
      );
      expect(mockedConnectDevice).not.toHaveBeenCalled();
      expect(onConnected).not.toHaveBeenCalled();
    });

    it.each([
      { reason: "another session", sessionId: "other-session", model: DeviceModelId.nanoX },
      { reason: "an unsupported model", sessionId: "session-id", model: DeviceModelId.stax },
    ])("rejects $reason", ({ sessionId, model }) => {
      getConnectedDevice.mockReturnValueOnce({
        ...makeConnectionResult().connectedDevice,
        sessionId,
      });
      const onConnected = jest.fn();

      const { result } = renderViewModel({
        deviceConnectionParams: {
          ...deviceConnectionParams,
          acceptedDeviceModelIds: [ledgerToDmkDeviceIdMap[model]],
        },
        onConnected,
      });

      expect(result.current.state.type).toBe(ConnectDeviceUIStateTypes.UnknownError);
      expect(mockReportFailure).toHaveBeenLastCalledWith(
        expect.objectContaining({ countsAsFailure: true }),
      );
      expect(onConnected).not.toHaveBeenCalled();
      expect(mockedTrack).not.toHaveBeenCalled();
    });
  });

  it("GIVEN the mock server transport is enabled WHEN rendering THEN connect device receives that flag", () => {
    setEnv("MOCK_SERVER_TRANSPORT", true);

    renderViewModel();

    expect(mockedConnectDevice).toHaveBeenCalledWith(
      expect.objectContaining({ isMockServerEnabled: true }),
    );
  });

  it("GIVEN accepted device model ids WHEN rendering the view model THEN it passes them to connect device", () => {
    // GIVEN
    const acceptedDeviceModelIds = [ledgerToDmkDeviceIdMap[DeviceModelId.stax]];

    // WHEN
    renderViewModel({
      deviceConnectionParams: { acceptedDeviceModelIds },
    });

    // THEN
    expect(mockedConnectDevice).toHaveBeenCalledWith(
      expect.objectContaining({
        acceptedDeviceModelIds: [DeviceModelId.stax],
      }),
    );
  });

  it("GIVEN the connect device flow emits a state WHEN observing the flow THEN it updates the view model state", () => {
    // GIVEN
    const { result } = renderViewModel();
    const discoveringState: ConnectDeviceUIState = {
      type: ConnectDeviceUIStateTypes.Discovering,
      devices: [],
    };

    // WHEN
    act(() => connectDeviceObserver?.next(discoveringState));

    // THEN
    expect(result.current.state).toBe(discoveringState);
  });

  describe("GIVEN the Connect Device flow emits tracking states", () => {
    it("WHEN Discovering and WaitingForSelectedDevice are observed THEN device_prompted fires once", () => {
      // GIVEN
      renderViewModel();

      // WHEN
      act(() =>
        connectDeviceObserver?.next({
          type: ConnectDeviceUIStateTypes.Discovering,
          devices: [],
        }),
      );
      act(() =>
        connectDeviceObserver?.next({
          type: ConnectDeviceUIStateTypes.WaitingForSelectedDevice,
          device: makeKnownDevice(),
        }),
      );

      // THEN
      expect(mockedTrack).toHaveBeenCalledTimes(1);
      expect(mockedTrack).toHaveBeenCalledWith("device_prompted", layerABaseProperties);
    });

    it("WHEN Connecting is observed repeatedly THEN device_connecting fires once with USB properties", () => {
      // GIVEN
      renderViewModel();
      const connectingState: ConnectDeviceUIState = {
        type: ConnectDeviceUIStateTypes.Connecting,
        device: makeKnownDevice({ deviceModelId: DeviceModelId.stax }),
      };

      // WHEN
      act(() => connectDeviceObserver?.next(connectingState));
      act(() => connectDeviceObserver?.next(connectingState));

      // THEN
      expect(mockedTrack).toHaveBeenCalledTimes(1);
      expect(mockedTrack).toHaveBeenCalledWith("device_connecting", {
        ...layerABaseProperties,
        modelId: DeviceModelId.stax,
        transport: "usb",
        matchedDevice: DeviceModelId.stax,
      });
    });

    it("WHEN a device connection succeeds THEN device_connected carries the model and USB transport", () => {
      // GIVEN
      renderViewModel();
      const connectionResult = makeConnectionResult();
      const wrappedOnConnected = mockedConnectDevice.mock.calls[0][0].onConnected;

      // WHEN
      act(() => wrappedOnConnected(connectionResult));

      // THEN
      expect(mockedTrack).toHaveBeenCalledWith("device_connected", {
        ...layerABaseProperties,
        modelId: DeviceModelId.nanoX,
        transport: "usb",
        matchedDevice: DeviceModelId.nanoX,
      });
    });
  });

  it("GIVEN the view model is subscribed WHEN unmounting THEN it unsubscribes from connect device", () => {
    // GIVEN
    const { unmount } = renderViewModel();

    // WHEN
    unmount();

    // THEN
    expect(mockUnsubscribe).toHaveBeenCalledTimes(1);
  });

  it("GIVEN a connection flow WHEN known devices change THEN it keeps the existing subscription", () => {
    // GIVEN
    const { store } = renderViewModel();

    // WHEN
    act(() => {
      store.dispatch({
        type: "ADD_DEVICE",
        payload: {
          deviceId: "",
          modelId: DeviceModelId.nanoX,
          wired: true,
        },
      });
    });

    // THEN
    expect(mockedConnectDevice).toHaveBeenCalledTimes(1);
    expect(mockUnsubscribe).not.toHaveBeenCalled();
  });

  it("GIVEN connect device reports a connection WHEN handling the result THEN it updates desktop device state and notifies the executor", () => {
    // GIVEN
    const onConnected = jest.fn();
    const { store } = renderViewModel({ onConnected });
    const connectionResult = makeConnectionResult();
    const wrappedOnConnected = mockedConnectDevice.mock.calls[0][0].onConnected;

    // WHEN
    act(() => wrappedOnConnected(connectionResult));

    // THEN
    expect(onConnected).toHaveBeenCalledWith(connectionResult);
    expect(store.getState().settings.devicesModelList).toContain(DeviceModelId.nanoX);
  });

  it("GIVEN desktop onboarding actions are available WHEN calling no-known-device handlers THEN it forwards to onboarding actions", () => {
    // GIVEN
    const { result } = renderViewModel();

    // WHEN
    result.current.onConnectLedgerDevice();
    result.current.onBuyLedgerDevice();

    // THEN
    expect(mockHandleConnect).toHaveBeenCalledTimes(1);
    expect(mockHandleBuyDevice).toHaveBeenCalledTimes(1);
  });

  describe("failure reporting", () => {
    const unknownConnectionErrorState: ConnectDeviceUIState = {
      type: ConnectDeviceUIStateTypes.ConnectionError,
      error: {
        type: BaseConnectionErrorTypes.Unknown,
        error: { _tag: "OpeningConnectionError" },
      },
      device: makeKnownDevice(),
      retry: jest.fn(),
      ignore: jest.fn(),
    };

    it("should report an unknown connection error as a failure when it is displayed", () => {
      renderViewModel();

      act(() => {
        connectDeviceObserver?.next(unknownConnectionErrorState);
      });

      expect(mockReportFailure).toHaveBeenLastCalledWith(
        expect.objectContaining({
          failureType: "ConnectionError",
          countsAsFailure: true,
          subError: "OpeningConnectionError",
          modelId: DeviceModelId.nanoX,
        }),
      );
    });

    it("should clear the reported failure when the flow leaves the error state", () => {
      renderViewModel();
      act(() => {
        connectDeviceObserver?.next(unknownConnectionErrorState);
      });

      act(() => {
        connectDeviceObserver?.next({
          type: ConnectDeviceUIStateTypes.Connecting,
          device: makeKnownDevice(),
        });
      });

      expect(mockReportFailure).toHaveBeenLastCalledWith(null);
    });
  });
});
