import React from "react";
import { Subject } from "rxjs";
import { act } from "@testing-library/react-native";
import { DeviceModelId } from "@ledgerhq/types-devices";
import type {
  ConnectAppEvent,
  Input as ConnectAppInput,
} from "@ledgerhq/live-common/hw/connectApp";
import type {
  ConnectManagerEvent,
  Input as ConnectManagerInput,
} from "@ledgerhq/live-common/hw/connectManager";
import type { DeviceInfo } from "@ledgerhq/types-live";
import { render, screen, waitFor } from "@tests/test-renderer";
import { HttpResponse, http, server } from "@tests/server";
import type { State } from "~/reducers/types";
import { ScreenName } from "~/const";
import DeviceConnect, { deviceConnectHeaderOptions } from "./index";

jest.mock("@react-navigation/native", () => ({
  ...jest.requireActual("@react-navigation/native"),
  useNavigation: jest.fn(() => ({ navigate: jest.fn(), addListener: jest.fn() })),
  useIsFocused: jest.fn(() => true),
}));

let connectAppSubject: Subject<ConnectAppEvent>;
let connectManagerSubject: Subject<ConnectManagerEvent>;

const mockConnectAppFactory = jest.fn();
const mockConnectAppTask = jest.fn((_input: ConnectAppInput) => connectAppSubject);
const mockConnectManagerTask = jest.fn((_input: ConnectManagerInput) => connectManagerSubject);

jest.mock("@ledgerhq/live-common/hw/connectApp", () => ({
  __esModule: true,
  default: (options?: unknown) => {
    mockConnectAppFactory(options);
    return (input: ConnectAppInput) => mockConnectAppTask(input);
  },
}));

jest.mock("@ledgerhq/live-common/hw/connectManager", () => ({
  __esModule: true,
  default: () => (input: ConnectManagerInput) => mockConnectManagerTask(input),
}));

const MOCK_SERVER_URL = "https://mock-server.test";
const endpoints = { devices: jest.fn<Response, [{ request: Request }]>() };

const withMockServerOn = (state: State): State => ({
  ...state,
  settings: {
    ...state.settings,
    mockServer: { enabled: true, url: MOCK_SERVER_URL, token: "token-1" },
  },
});

const makeNavigation = () => ({
  pop: jest.fn(),
  setOptions: jest.fn(),
});

const seFlags = Buffer.from([7]);

const mockDeviceInfo: DeviceInfo = {
  version: "2.2.3",
  mcuVersion: "2.30",
  majMin: "2.2",
  providerName: null,
  targetId: 0x33000004,
  isOSU: false,
  isBootloader: false,
  isRecoveryMode: false,
  managerAllowed: true,
  pinValidated: true,
  seFlags,
};

describe("DeviceConnect screen", () => {
  beforeEach(() => {
    jest.useRealTimers();
    jest.clearAllMocks();
    connectAppSubject = new Subject<ConnectAppEvent>();
    connectManagerSubject = new Subject<ConnectManagerEvent>();
    endpoints.devices
      .mockReset()
      .mockImplementation(() =>
        HttpResponse.json([
          { id: "device-1", name: "Mock Stax", device_type: "stax", connectivity_type: "BLE" },
        ]),
      );
    server.use(http.get(`${MOCK_SERVER_URL}/devices`, endpoints.devices));
  });

  afterEach(() => {
    connectAppSubject.complete();
    connectManagerSubject.complete();
  });

  afterAll(() => {
    jest.useFakeTimers();
  });

  it("should use connectApp by default and invoke onSuccess once after modal dismissal", async () => {
    const navigation = makeNavigation();
    const onSuccess = jest.fn();
    const route = {
      key: "device-connect",
      name: ScreenName.DeviceConnect,
      params: {
        appName: "Ethereum",
        requireLatestFirmware: true,
        allowPartialDependencies: true,
        allowNonOnboardedDevice: true,
        skipAppInstallIfNotFound: true,
        onSuccess,
      },
    };

    const { user } = render(
      <DeviceConnect navigation={navigation as never} route={route as never} />,
      {
        overrideInitialState: withMockServerOn,
      },
    );

    await user.press(await screen.findByText("Mock Stax"));

    await waitFor(() => expect(mockConnectAppTask).toHaveBeenCalledTimes(1));
    expect(mockConnectAppFactory).toHaveBeenCalledWith({ allowNonOnboardedDevice: true });
    expect(mockConnectAppTask).toHaveBeenCalledWith(
      expect.objectContaining({
        deviceId: "mockserver|device-1",
        request: expect.objectContaining({
          appName: "Ethereum",
          requireLatestFirmware: true,
          allowPartialDependencies: true,
        }),
      }),
    );

    const appAndVersion = { name: "Ethereum", version: "1.10.0", flags: Buffer.from([0]) };
    act(() => {
      connectAppSubject.next({ type: "opened", app: appAndVersion });
    });

    await waitFor(() => expect(onSuccess).toHaveBeenCalledTimes(1));
    expect(screen.queryByTestId("device-action-modal")).toBeNull();
    expect(onSuccess).toHaveBeenCalledWith(
      expect.objectContaining({
        device: expect.objectContaining({
          deviceId: "mockserver|device-1",
          modelId: DeviceModelId.stax,
        }),
        appAndVersion,
      }),
    );
    expect(navigation.pop).toHaveBeenCalledTimes(1);
  });

  it("should run Manager flow when allowManager is true and invoke onSuccess once with BOLOS AppResult after dismissal", async () => {
    const navigation = makeNavigation();
    const onSuccess = jest.fn();
    const route = {
      key: "device-connect",
      name: ScreenName.DeviceConnect,
      params: {
        allowManager: true,
        onSuccess,
      },
    };

    const { user } = render(
      <DeviceConnect navigation={navigation as never} route={route as never} />,
      {
        overrideInitialState: withMockServerOn,
      },
    );

    await user.press(await screen.findByText("Mock Stax"));

    await waitFor(() => expect(mockConnectManagerTask).toHaveBeenCalledTimes(1));
    expect(mockConnectAppTask).not.toHaveBeenCalled();

    act(() => {
      connectManagerSubject.next({ type: "device-permission-requested" });
    });

    expect(await screen.findByText("Allow a secure connection with Ledger")).toBeVisible();

    act(() => {
      connectManagerSubject.next({ type: "device-permission-granted" });
      connectManagerSubject.next({ type: "listingApps", deviceInfo: mockDeviceInfo });
      connectManagerSubject.next({
        type: "result",
        result: {
          appByName: {},
          appsListNames: [],
          installedAvailable: true,
          installed: [],
          installedLanguagePack: undefined,
          deviceInfo: mockDeviceInfo,
          deviceModelId: DeviceModelId.stax,
          deviceName: "Mock Stax",
          firmware: null,
          customImageBlocks: 0,
        },
      });
    });

    await waitFor(() => expect(onSuccess).toHaveBeenCalledTimes(1));
    expect(screen.queryByTestId("device-action-modal")).toBeNull();
    expect(onSuccess).toHaveBeenCalledWith({
      device: expect.objectContaining({
        deviceId: "mockserver|device-1",
        modelId: DeviceModelId.stax,
      }),
      appAndVersion: {
        name: "BOLOS",
        version: "2.2.3",
        flags: seFlags,
      },
    });
    expect(navigation.pop).toHaveBeenCalledTimes(1);
  });

  it("should reset the selected device when DeviceActionModal is dismissed before completion", async () => {
    const navigation = makeNavigation();
    const onSuccess = jest.fn();
    const route = {
      key: "device-connect",
      name: ScreenName.DeviceConnect,
      params: {
        allowManager: true,
        onSuccess,
      },
    };

    const { user } = render(
      <DeviceConnect navigation={navigation as never} route={route as never} />,
      {
        overrideInitialState: withMockServerOn,
      },
    );

    await user.press(await screen.findByText("Mock Stax"));
    await waitFor(() => expect(screen.getByTestId("device-action-modal")).toBeVisible());

    await user.press(screen.getByTestId("drawer-backdrop"));

    await waitFor(() => expect(screen.queryByTestId("device-action-modal")).toBeNull());
    expect(onSuccess).not.toHaveBeenCalled();
    expect(navigation.pop).not.toHaveBeenCalled();
  });

  it("should return header options with title", () => {
    const options = deviceConnectHeaderOptions(((k: string) => k) as never);
    expect(options.headerShown).toBe(true);
    expect(options.title).toBe("deviceConnect.title");
  });
});
