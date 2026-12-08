import {
  DeviceModelId,
  type DeviceManagementKit,
  type DiscoveredDevice,
  type TransportIdentifier,
} from "@ledgerhq/device-management-kit";
import { speculosIdentifier } from "@ledgerhq/device-transport-kit-speculos";
import {
  connectNewDeviceUseCase as sharedConnectNewDeviceUseCase,
  DefaultDeviceDiscoveryService,
} from "@ledgerhq/live-dmk-shared";
import { NEVER, startWith } from "rxjs";

import { createConnectionError } from "../connectDevice/utils";
import { MockServerDeviceDiscoverySource } from "../connectDevice/discoveryService/sources/MockServerDeviceDiscoverySource";
import { SpeculosDeviceDiscoverySource } from "../connectDevice/discoveryService/sources/SpeculosDeviceDiscoverySource";
import { WebHidDeviceDiscoverySource } from "../connectDevice/discoveryService/sources/WebHidDeviceDiscoverySource";
import { connectNewDevice, type ConnectNewDeviceInput } from "./connectNewDevice";
import { filterListedDevices } from "./filterListedDevices";
import { getDiscoveredDeviceKey } from "./getDiscoveredDeviceKey";
import { ConnectNewDeviceUIStateTypes, type DesktopConnectNewDeviceUIState } from "./types";

const WEB_HID = "WEB-HID" as TransportIdentifier;
const MOCK_SERVER = "MOCKSERVER" as TransportIdentifier;

jest.mock("@ledgerhq/live-dmk-shared", () => {
  const actual = jest.requireActual("@ledgerhq/live-dmk-shared");

  return {
    ...actual,
    connectNewDeviceUseCase: jest.fn(actual.connectNewDeviceUseCase),
  };
});

jest.mock("../connectDevice/discoveryService/sources/WebHidDeviceDiscoverySource", () => ({
  WebHidDeviceDiscoverySource: jest.fn().mockImplementation(() => ({
    listen: () => jest.requireActual("rxjs").NEVER,
    transportId: "WEB-HID",
  })),
}));

jest.mock("../connectDevice/discoveryService/sources/SpeculosDeviceDiscoverySource", () => ({
  SpeculosDeviceDiscoverySource: jest.fn().mockImplementation(() => ({
    listen: () => jest.requireActual("rxjs").NEVER,
    transportId: jest.requireActual("@ledgerhq/device-transport-kit-speculos").speculosIdentifier,
  })),
}));

jest.mock("../connectDevice/discoveryService/sources/MockServerDeviceDiscoverySource", () => ({
  MockServerDeviceDiscoverySource: jest.fn().mockImplementation(() => ({
    listen: () => jest.requireActual("rxjs").NEVER,
    transportId: "MOCKSERVER",
  })),
}));

const NEVER_RESOLVED = new Promise<never>(() => {});

const makeDiscoveredDevice = (transport: TransportIdentifier, id: string): DiscoveredDevice =>
  ({
    id,
    name: "Nano X 1A2B",
    deviceModel: { id: "nanoX", model: DeviceModelId.NANO_X, name: "Ledger Nano X" },
    transport,
  }) as DiscoveredDevice;

const discoverOn = (
  source: typeof WebHidDeviceDiscoverySource | typeof MockServerDeviceDiscoverySource,
  devices: Array<DiscoveredDevice>,
) => {
  jest.mocked(source).mockImplementationOnce(
    () =>
      ({
        transportId: devices[0].transport,
        listen: () => NEVER.pipe(startWith({ type: "devices", devices })),
      }) as unknown as WebHidDeviceDiscoverySource & MockServerDeviceDiscoverySource,
  );
};

const setupTest = (overrides: Partial<ConnectNewDeviceInput> = {}) => {
  const input: ConnectNewDeviceInput = {
    dmk: {
      connect: jest.fn(() => NEVER_RESOLVED),
      listConnectedDevices: jest.fn(() => []),
    } as unknown as DeviceManagementKit,
    onConnected: jest.fn(),
    onClose: jest.fn(),
    isMockServerEnabled: false,
    ...overrides,
  };
  const states: Array<DesktopConnectNewDeviceUIState> = [];
  const subscription = connectNewDevice(input).subscribe(state => states.push(state));

  return { input, states, subscription, lastState: () => states[states.length - 1] };
};

describe("desktop connectNewDevice", () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  it("GIVEN a desktop input, WHEN the flow starts, THEN it should delegate to the shared use case with the desktop dependencies", () => {
    // GIVEN
    const autoConnect = true;

    // WHEN
    const { input, subscription } = setupTest({ autoConnect, successDelay: 500 });

    // THEN
    expect(WebHidDeviceDiscoverySource).toHaveBeenCalledWith(input.dmk);
    expect(SpeculosDeviceDiscoverySource).toHaveBeenCalledWith(input.dmk);
    expect(jest.mocked(sharedConnectNewDeviceUseCase)).toHaveBeenCalledWith({
      ...input,
      deviceDiscoveryService: expect.any(DefaultDeviceDiscoveryService),
      mapConnectionError: createConnectionError,
      getDiscoveredDeviceKey,
      filterListedDevices,
    });

    subscription.unsubscribe();
  });

  it("GIVEN the mock server is off, WHEN the flow starts, THEN it should scan WebHID and Speculos only", () => {
    // GIVEN
    const isMockServerEnabled = false;

    // WHEN
    const { lastState, subscription } = setupTest({ isMockServerEnabled });

    // THEN
    expect(MockServerDeviceDiscoverySource).not.toHaveBeenCalled();
    expect(lastState()).toEqual(
      expect.objectContaining({
        type: ConnectNewDeviceUIStateTypes.Discovering,
        scanningTransports: [WEB_HID, speculosIdentifier],
      }),
    );

    subscription.unsubscribe();
  });

  it("GIVEN the mock server is on, WHEN the flow starts, THEN it should scan the mock server only", () => {
    // GIVEN
    const isMockServerEnabled = true;

    // WHEN
    const { input, lastState, subscription } = setupTest({ isMockServerEnabled });

    // THEN
    expect(MockServerDeviceDiscoverySource).toHaveBeenCalledWith(input.dmk);
    expect(WebHidDeviceDiscoverySource).not.toHaveBeenCalled();
    expect(SpeculosDeviceDiscoverySource).not.toHaveBeenCalled();
    expect(lastState()).toEqual(
      expect.objectContaining({
        type: ConnectNewDeviceUIStateTypes.Discovering,
        scanningTransports: [MOCK_SERVER],
      }),
    );

    subscription.unsubscribe();
  });

  it("GIVEN auto-connect and one plugged USB device, WHEN the flow starts, THEN it should connect to it", () => {
    // GIVEN
    const usbDevice = makeDiscoveredDevice(WEB_HID, "usb-id");
    discoverOn(WebHidDeviceDiscoverySource, [usbDevice]);

    // WHEN
    const { input, lastState, subscription } = setupTest({ autoConnect: true });

    // THEN
    expect(lastState()?.type).toBe(ConnectNewDeviceUIStateTypes.Connecting);
    expect(input.dmk.connect).toHaveBeenCalledWith(expect.objectContaining({ device: usbDevice }));

    subscription.unsubscribe();
  });

  it("GIVEN auto-connect and two plugged USB devices of the same model, WHEN the flow starts, THEN it should list both", () => {
    // GIVEN
    discoverOn(WebHidDeviceDiscoverySource, [
      makeDiscoveredDevice(WEB_HID, "first-id"),
      makeDiscoveredDevice(WEB_HID, "second-id"),
    ]);

    // WHEN
    const { input, lastState, subscription } = setupTest({ autoConnect: true });

    // THEN
    const state = lastState();
    expect(input.dmk.connect).not.toHaveBeenCalled();
    expect(
      state?.type === ConnectNewDeviceUIStateTypes.Discovering &&
        state.devices.map(({ device }) => device.id),
    ).toEqual(["first-id", "second-id"]);

    subscription.unsubscribe();
  });
});
