import React from "react";
import { Subject } from "rxjs";
import { DeviceModelId } from "@ledgerhq/types-devices";
import type { Device } from "@ledgerhq/live-common/hw/actions/types";
import type {
  ConnectAppEvent,
  Input as ConnectAppInput,
} from "@ledgerhq/live-common/hw/connectApp";
import type {
  ConnectManagerEvent,
  Input as ConnectManagerInput,
} from "@ledgerhq/live-common/hw/connectManager";
import type { DeviceInfo } from "@ledgerhq/types-live";
import { act, render, screen, waitFor } from "tests/testSetup";
import ConnectDevice from "./index";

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

const mockDevice: Device = {
  deviceId: "dev-1",
  modelId: DeviceModelId.nanoX,
  wired: true,
};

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

describe("ConnectDevice modal", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    connectAppSubject = new Subject<ConnectAppEvent>();
    connectManagerSubject = new Subject<ConnectManagerEvent>();
    const node = document.createElement("div");
    node.id = "modals";
    document.body.appendChild(node);
  });

  afterEach(() => {
    connectAppSubject.complete();
    connectManagerSubject.complete();
    document.getElementById("modals")?.remove();
  });

  const makeInitialState = (data: { onResult: jest.Mock; onCancel?: jest.Mock }) => ({
    devices: {
      currentDevice: mockDevice,
      devices: [mockDevice],
    },
    settings: {
      devicesModelList: [],
      lastSeenDevice: {
        modelId: DeviceModelId.nanoX,
        deviceInfo: mockDeviceInfo,
        apps: [],
      },
    },
    modals: {
      MODAL_CONNECT_DEVICE: {
        isOpened: true,
        data,
      },
    },
  });

  it("should use connectApp by default, forward AppResult to onResult, and close the modal", async () => {
    const onResult = jest.fn();
    const { store } = render(
      <ConnectDevice
        appName="Ethereum"
        requireLatestFirmware
        allowPartialDependencies
        allowNonOnboardedDevice
        skipAppInstallIfNotFound
        onResult={onResult}
      />,
      {
        initialState: makeInitialState({ onResult }),
      },
    );

    expect(screen.getByText("Loading...")).toBeVisible();
    await waitFor(() => expect(mockConnectAppTask).toHaveBeenCalledTimes(1));
    expect(mockConnectAppFactory).toHaveBeenCalledWith({ allowNonOnboardedDevice: true });
    expect(mockConnectAppTask).toHaveBeenCalledWith(
      expect.objectContaining({
        deviceId: mockDevice.deviceId,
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

    await waitFor(() => expect(onResult).toHaveBeenCalledTimes(1));
    expect(onResult).toHaveBeenCalledWith(
      expect.objectContaining({
        device: mockDevice,
        appAndVersion,
      }),
    );
    expect(store.getState().modals.MODAL_CONNECT_DEVICE?.isOpened).toBe(false);
  });

  it("should run Manager flow when allowManager is true, deliver BOLOS AppResult, and close the modal", async () => {
    const onResult = jest.fn();
    const { store } = render(<ConnectDevice allowManager onResult={onResult} />, {
      initialState: makeInitialState({ onResult }),
    });

    expect(screen.getByText("Loading...")).toBeVisible();
    await waitFor(() => expect(mockConnectManagerTask).toHaveBeenCalledTimes(1));
    expect(mockConnectAppTask).not.toHaveBeenCalled();

    act(() => {
      connectManagerSubject.next({ type: "device-permission-requested" });
    });

    expect(await screen.findByText("Allow secure connection")).toBeVisible();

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
          deviceModelId: DeviceModelId.nanoX,
          deviceName: "Ledger Nano X",
          firmware: null,
          customImageBlocks: 0,
        },
      });
    });

    await waitFor(() => expect(onResult).toHaveBeenCalledTimes(1));
    expect(onResult).toHaveBeenCalledWith({
      device: mockDevice,
      appAndVersion: {
        name: "BOLOS",
        version: "2.2.3",
        flags: seFlags,
      },
    });
    expect(store.getState().modals.MODAL_CONNECT_DEVICE?.isOpened).toBe(false);
  });

  it("should call onCancel and close the modal when the close button is clicked", async () => {
    const onResult = jest.fn();
    const onCancel = jest.fn();
    const { user, store } = render(<ConnectDevice onResult={onResult} onCancel={onCancel} />, {
      initialState: makeInitialState({ onResult, onCancel }),
    });

    await user.click(screen.getByTestId("modal-close-button"));

    expect(onCancel).toHaveBeenCalledWith("Interrupted by user");
    expect(store.getState().modals.MODAL_CONNECT_DEVICE?.isOpened).toBe(false);
  });
});
