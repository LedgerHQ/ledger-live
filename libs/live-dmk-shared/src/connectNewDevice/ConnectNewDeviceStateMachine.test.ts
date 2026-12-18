import {
  type ConnectedDevice,
  DeviceModelId as DMKDeviceModelId,
  type DeviceManagementKit,
  type DiscoveredDevice,
  type TransportIdentifier,
} from "@ledgerhq/device-management-kit";
import { DeviceModelId } from "@ledgerhq/types-devices";
import { BehaviorSubject, Subject, type Observer } from "rxjs";

import { DEFAULT_DEVICE_NOT_FOUND_DELAY, DEFAULT_SUCCESS_DELAY } from "./constants";
import { DefaultConnectNewDeviceStateMachine } from "./ConnectNewDeviceStateMachine";
import {
  ConnectNewDeviceUIStateTypes,
  type ConnectNewDeviceFilterListedDevices,
  type ConnectNewDeviceGetDiscoveredDeviceKey,
  type ConnectNewDeviceMapConnectionError,
  type ConnectNewDeviceUIState,
  type ConnectNewDeviceUIStateType,
  type SelectableDevice,
} from "./types";
import {
  BaseConnectionErrorTypes,
  BaseDiscoveryErrorTypes,
  type BaseConnectionError,
  type UnknownDiscoveryError,
} from "../deviceConnectivity/types";
import { createFakeDeviceDiscoveryService } from "../deviceConnectivity/discoveryService/__test-utils__/createFakeDeviceDiscoveryService";

const bleTransport = "RN_BLE" as TransportIdentifier;
const usbTransport = "RN_HID" as TransportIdentifier;

const nanoX: DiscoveredDevice = {
  id: "nano-x-id",
  name: "Nano X 1A2B",
  deviceModel: { id: "nanoX", model: DMKDeviceModelId.NANO_X, name: "Ledger Nano X" },
  transport: bleTransport,
} as DiscoveredDevice;

const stax: DiscoveredDevice = {
  id: "stax-id",
  name: "Stax 3C4D",
  deviceModel: { id: "stax", model: DMKDeviceModelId.STAX, name: "Ledger Stax" },
  transport: bleTransport,
} as DiscoveredDevice;

const nanoXDevice = {
  transport: bleTransport,
  deviceModelId: DeviceModelId.nanoX,
  id: "nano-x-id",
  name: "Nano X 1A2B",
};

const makeConnectedDevice = (overrides: Partial<ConnectedDevice> = {}): ConnectedDevice =>
  ({
    id: "connected-device-id",
    sessionId: "session-id",
    modelId: DMKDeviceModelId.NANO_X,
    name: "Nano X 1A2B",
    type: "BLE",
    transport: bleTransport,
    ...overrides,
  }) as ConnectedDevice;

const makeDiscoveryError = (
  overrides: Partial<Omit<UnknownDiscoveryError, "type">> = {},
): UnknownDiscoveryError => ({
  type: BaseDiscoveryErrorTypes.Unknown,
  transportId: bleTransport,
  ...overrides,
});

const flushPromises = () => jest.advanceTimersByTimeAsync(0);

const getDeviceKeyById: ConnectNewDeviceGetDiscoveredDeviceKey = ({ transport, id }) =>
  `${transport}:${id}`;

const select = (selectableDevice: SelectableDevice) => {
  if (!selectableDevice.isAvailable) {
    throw new Error(`${selectableDevice.device.id} is not available`);
  }
  selectableDevice.onSelect();
};

type SetupTestOptions = {
  readonly transportIds?: Array<TransportIdentifier>;
  readonly connect?: jest.Mock;
  readonly connectedDevice?: ConnectedDevice;
  /** Returned by `dmk.listConnectedDevices`. */
  readonly openSessions?: Array<ConnectedDevice>;
  readonly mapConnectionError?: ConnectNewDeviceMapConnectionError;
  readonly getDiscoveredDeviceKey?: ConnectNewDeviceGetDiscoveredDeviceKey;
  readonly filterListedDevices?: ConnectNewDeviceFilterListedDevices;
  readonly buildCompatDeviceId?: (device: ConnectedDevice) => string;
  readonly deviceNotFoundDelay?: number;
  readonly successDelay?: number;
  readonly embedded?: boolean;
  readonly autoConnect?: boolean;
  /** Replayed by the discovery service to each new subscriber. */
  readonly alreadyDiscoveredDevices?: Array<DiscoveredDevice>;
};

const startedMachines: Array<DefaultConnectNewDeviceStateMachine> = [];

const setupTest = ({
  transportIds = [bleTransport, usbTransport],
  connect = jest.fn().mockResolvedValue("session-id"),
  connectedDevice = makeConnectedDevice(),
  openSessions = [],
  mapConnectionError = jest.fn(error => ({ type: BaseConnectionErrorTypes.Unknown, error })),
  getDiscoveredDeviceKey = getDeviceKeyById,
  filterListedDevices,
  buildCompatDeviceId,
  deviceNotFoundDelay,
  successDelay,
  embedded,
  autoConnect,
  alreadyDiscoveredDevices,
}: SetupTestOptions = {}) => {
  const discoveredDevices = alreadyDiscoveredDevices
    ? new BehaviorSubject<Array<DiscoveredDevice>>(alreadyDiscoveredDevices)
    : new Subject<Array<DiscoveredDevice>>();
  const errors = new Subject<UnknownDiscoveryError>();
  const dmk = {
    connect,
    getConnectedDevice: jest.fn(() => connectedDevice),
    disconnect: jest.fn().mockResolvedValue(undefined),
    listConnectedDevices: jest.fn(() => openSessions),
  } as unknown as DeviceManagementKit;
  const onConnected = jest.fn();
  const onClose = jest.fn();

  const states: Array<ConnectNewDeviceUIState> = [];
  const observer: Observer<ConnectNewDeviceUIState> = {
    next: state => states.push(state),
    error: jest.fn(),
    complete: jest.fn(),
  };

  const deviceDiscoveryService = createFakeDeviceDiscoveryService({
    transportIds,
    discoveredDevices,
    errors,
    onStop: () => discoveredDevices.next([]),
  });

  const machine = new DefaultConnectNewDeviceStateMachine({
    dmk,
    deviceDiscoveryService,
    observer,
    onConnected,
    onClose,
    mapConnectionError,
    getDiscoveredDeviceKey,
    ...(filterListedDevices ? { filterListedDevices } : {}),
    ...(buildCompatDeviceId ? { buildCompatDeviceId } : {}),
    ...(deviceNotFoundDelay === undefined ? {} : { deviceNotFoundDelay }),
    ...(successDelay === undefined ? {} : { successDelay }),
    ...(embedded === undefined ? {} : { embedded }),
    ...(autoConnect === undefined ? {} : { autoConnect }),
  });
  startedMachines.push(machine);

  const lastState = <TType extends ConnectNewDeviceUIStateType>(type: TType) => {
    const state = states[states.length - 1];
    expect(state?.type).toBe(type);
    return state as Extract<ConnectNewDeviceUIState, { type: TType }>;
  };

  return {
    connect,
    deviceDiscoveryService,
    discoverDevices: (devices: Array<DiscoveredDevice>) => discoveredDevices.next(devices),
    dmk,
    emitDiscoveryError: (error: UnknownDiscoveryError) => errors.next(error),
    lastState,
    machine,
    observer,
    onConnected,
    onClose,
    states,
  };
};

const connectToNanoX = async (setup: ReturnType<typeof setupTest>) => {
  setup.machine.start();
  setup.discoverDevices([nanoX]);
  select(setup.lastState(ConnectNewDeviceUIStateTypes.Discovering).devices[0]);
  await flushPromises();
};

describe("ConnectNewDeviceStateMachine", () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    startedMachines.splice(0).forEach(machine => machine.stop());
    jest.clearAllMocks();
    jest.useRealTimers();
  });

  describe("Discovering", () => {
    it("should start discovery on every transport when the machine starts", () => {
      const { deviceDiscoveryService, lastState, machine } = setupTest();

      machine.start();

      expect(deviceDiscoveryService.start).toHaveBeenCalledWith({ ignoreTransportIdentifiers: [] });
      expect(lastState(ConnectNewDeviceUIStateTypes.Discovering)).toEqual({
        type: ConnectNewDeviceUIStateTypes.Discovering,
        devices: [],
        scanningTransports: [bleTransport, usbTransport],
        showDeviceNotFound: false,
      });
    });

    it("should emit every discovered device as a selectable device when devices are discovered", () => {
      const { discoverDevices, lastState, machine } = setupTest();

      machine.start();
      discoverDevices([nanoX, stax]);

      expect(lastState(ConnectNewDeviceUIStateTypes.Discovering).devices).toEqual([
        {
          key: `${bleTransport}:nano-x-id`,
          device: nanoXDevice,
          isAvailable: true,
          onSelect: expect.any(Function),
        },
        {
          key: `${bleTransport}:stax-id`,
          device: {
            transport: bleTransport,
            deviceModelId: DeviceModelId.stax,
            id: "stax-id",
            name: "Stax 3C4D",
          },
          isAvailable: true,
          onSelect: expect.any(Function),
        },
      ]);
    });

    it("should keep the devices in the order of their first discovery when discovery reorders them", () => {
      const { discoverDevices, lastState, machine } = setupTest();

      machine.start();
      discoverDevices([nanoX]);
      discoverDevices([stax, nanoX]);

      expect(
        lastState(ConnectNewDeviceUIStateTypes.Discovering).devices.map(({ device }) => device.id),
      ).toEqual(["nano-x-id", "stax-id"]);
    });

    it("should keep a device that discovery no longer reports at its position, not available", () => {
      const { discoverDevices, lastState, machine } = setupTest();

      machine.start();
      discoverDevices([nanoX, stax]);
      discoverDevices([stax]);

      expect(lastState(ConnectNewDeviceUIStateTypes.Discovering).devices).toEqual([
        { key: `${bleTransport}:nano-x-id`, device: nanoXDevice, isAvailable: false },
        expect.objectContaining({ device: expect.objectContaining({ id: "stax-id" }) }),
      ]);
    });

    it("should make a device available again at its position when discovery reports it again", () => {
      const { discoverDevices, lastState, machine } = setupTest();

      machine.start();
      discoverDevices([nanoX, stax]);
      discoverDevices([stax]);
      discoverDevices([stax, nanoX]);

      expect(lastState(ConnectNewDeviceUIStateTypes.Discovering).devices[0]).toEqual({
        key: `${bleTransport}:nano-x-id`,
        device: nanoXDevice,
        isAvailable: true,
        onSelect: expect.any(Function),
      });
    });

    it("should identify the devices with the injected key", () => {
      const usbNanoX = { ...nanoX, id: "usb-id-1", transport: usbTransport };
      const { discoverDevices, lastState, machine } = setupTest({
        getDiscoveredDeviceKey: ({ transport, deviceModel }) => `${transport}:${deviceModel.model}`,
      });

      machine.start();
      discoverDevices([usbNanoX]);
      discoverDevices([{ ...usbNanoX, id: "usb-id-2" }]);

      expect(lastState(ConnectNewDeviceUIStateTypes.Discovering).devices).toEqual([
        {
          key: `${usbTransport}:${DMKDeviceModelId.NANO_X}`,
          device: expect.objectContaining({ id: "usb-id-2" }),
          isAvailable: true,
          onSelect: expect.any(Function),
        },
      ]);
    });

    it("should emit only the devices that the injected filter keeps, at their positions", () => {
      const { discoverDevices, lastState, machine } = setupTest({
        filterListedDevices: listedDevices =>
          listedDevices.filter(({ isAvailable }) => isAvailable),
      });
      const listedIds = () =>
        lastState(ConnectNewDeviceUIStateTypes.Discovering).devices.map(({ device }) => device.id);

      machine.start();
      discoverDevices([nanoX, stax]);
      discoverDevices([stax]);
      expect(listedIds()).toEqual(["stax-id"]);

      discoverDevices([stax, nanoX]);
      expect(listedIds()).toEqual(["nano-x-id", "stax-id"]);
    });
  });

  describe("Device not found delay", () => {
    it("should not show device not found before the default delay has elapsed", () => {
      const { lastState, machine } = setupTest();

      machine.start();
      jest.advanceTimersByTime(DEFAULT_DEVICE_NOT_FOUND_DELAY - 1);

      expect(lastState(ConnectNewDeviceUIStateTypes.Discovering).showDeviceNotFound).toBe(false);
    });

    it("should show device not found when the default delay has elapsed", () => {
      const { lastState, machine } = setupTest();

      machine.start();
      jest.advanceTimersByTime(DEFAULT_DEVICE_NOT_FOUND_DELAY);

      expect(lastState(ConnectNewDeviceUIStateTypes.Discovering).showDeviceNotFound).toBe(true);
    });

    it("should use the injected delay when one is given", () => {
      const { lastState, machine } = setupTest({ deviceNotFoundDelay: 1_000 });

      machine.start();
      jest.advanceTimersByTime(1_000);

      expect(lastState(ConnectNewDeviceUIStateTypes.Discovering).showDeviceNotFound).toBe(true);
    });

    it("should keep device not found shown when devices are discovered after the delay", () => {
      const { discoverDevices, lastState, machine } = setupTest();

      machine.start();
      jest.advanceTimersByTime(DEFAULT_DEVICE_NOT_FOUND_DELAY);
      discoverDevices([nanoX]);

      expect(lastState(ConnectNewDeviceUIStateTypes.Discovering).showDeviceNotFound).toBe(true);
    });

    it("should hide device not found and restart the delay when discovery starts again", () => {
      const { emitDiscoveryError, lastState, machine } = setupTest();

      machine.start();
      jest.advanceTimersByTime(DEFAULT_DEVICE_NOT_FOUND_DELAY);
      emitDiscoveryError(makeDiscoveryError());
      lastState(ConnectNewDeviceUIStateTypes.DiscoveryError).ignore();

      expect(lastState(ConnectNewDeviceUIStateTypes.Discovering).showDeviceNotFound).toBe(false);
      jest.advanceTimersByTime(DEFAULT_DEVICE_NOT_FOUND_DELAY);
      expect(lastState(ConnectNewDeviceUIStateTypes.Discovering).showDeviceNotFound).toBe(true);
    });

    it("should cancel the delay when the machine leaves Discovering", () => {
      const { emitDiscoveryError, lastState, machine, states } = setupTest();

      machine.start();
      emitDiscoveryError(makeDiscoveryError());
      const statesCountBeforeDelay = states.length;
      jest.advanceTimersByTime(DEFAULT_DEVICE_NOT_FOUND_DELAY);

      expect(states).toHaveLength(statesCountBeforeDelay);
      lastState(ConnectNewDeviceUIStateTypes.DiscoveryError);
    });
  });

  describe("Discovery errors", () => {
    it("should stop discovery and emit the DiscoveryError when discovery fails", () => {
      const { deviceDiscoveryService, emitDiscoveryError, lastState, machine } = setupTest();
      const discoveryError = makeDiscoveryError();

      machine.start();
      emitDiscoveryError(discoveryError);

      expect(deviceDiscoveryService.stop).toHaveBeenCalledTimes(1);
      expect(lastState(ConnectNewDeviceUIStateTypes.DiscoveryError).error).toBe(discoveryError);
    });

    it("should offer retry when the error has a resolution", () => {
      const { emitDiscoveryError, lastState, machine } = setupTest();

      machine.start();
      emitDiscoveryError(makeDiscoveryError({ resolution: { type: "prompt", retry: jest.fn() } }));

      expect(lastState(ConnectNewDeviceUIStateTypes.DiscoveryError).retry).toEqual(
        expect.any(Function),
      );
    });

    it("should not offer retry when the error resolution is none", () => {
      const { emitDiscoveryError, lastState, machine } = setupTest();

      machine.start();
      emitDiscoveryError(makeDiscoveryError({ resolution: { type: "none" } }));

      expect(lastState(ConnectNewDeviceUIStateTypes.DiscoveryError).retry).toBeUndefined();
    });

    it("should not offer retry when the error has no resolution", () => {
      const { emitDiscoveryError, lastState, machine } = setupTest();

      machine.start();
      emitDiscoveryError(makeDiscoveryError());

      expect(lastState(ConnectNewDeviceUIStateTypes.DiscoveryError).retry).toBeUndefined();
    });

    it("should restart discovery without the error transport when the error is ignored", () => {
      const { deviceDiscoveryService, emitDiscoveryError, lastState, machine } = setupTest();

      machine.start();
      emitDiscoveryError(makeDiscoveryError({ transportId: bleTransport }));
      lastState(ConnectNewDeviceUIStateTypes.DiscoveryError).ignore();

      expect(deviceDiscoveryService.start).toHaveBeenLastCalledWith({
        ignoreTransportIdentifiers: [bleTransport],
      });
      expect(lastState(ConnectNewDeviceUIStateTypes.Discovering).scanningTransports).toEqual([
        usbTransport,
      ]);
    });

    it("should show no devices from the previous discovery when the error is ignored", () => {
      const { discoverDevices, emitDiscoveryError, lastState, machine } = setupTest();

      machine.start();
      discoverDevices([nanoX]);
      emitDiscoveryError(makeDiscoveryError());
      lastState(ConnectNewDeviceUIStateTypes.DiscoveryError).ignore();

      expect(lastState(ConnectNewDeviceUIStateTypes.Discovering).devices).toEqual([]);
    });

    it("should skip every ignored transport when errors are ignored on several transports", () => {
      const { deviceDiscoveryService, emitDiscoveryError, lastState, machine } = setupTest();

      machine.start();
      emitDiscoveryError(makeDiscoveryError({ transportId: bleTransport }));
      lastState(ConnectNewDeviceUIStateTypes.DiscoveryError).ignore();
      emitDiscoveryError(makeDiscoveryError({ transportId: bleTransport }));
      lastState(ConnectNewDeviceUIStateTypes.DiscoveryError).ignore();
      emitDiscoveryError(makeDiscoveryError({ transportId: usbTransport }));
      lastState(ConnectNewDeviceUIStateTypes.DiscoveryError).ignore();

      expect(deviceDiscoveryService.start).toHaveBeenLastCalledWith({
        ignoreTransportIdentifiers: [bleTransport, usbTransport],
      });
      expect(lastState(ConnectNewDeviceUIStateTypes.Discovering).scanningTransports).toEqual([]);
    });

    it("should keep every transport when an error without transport is ignored", () => {
      const { deviceDiscoveryService, emitDiscoveryError, lastState, machine } = setupTest();

      machine.start();
      emitDiscoveryError(makeDiscoveryError({ transportId: undefined }));
      lastState(ConnectNewDeviceUIStateTypes.DiscoveryError).ignore();

      expect(deviceDiscoveryService.start).toHaveBeenLastCalledWith({
        ignoreTransportIdentifiers: [],
      });
    });

    it("should restart discovery when the retry succeeds", async () => {
      const retry = jest.fn().mockResolvedValue(true);
      const { deviceDiscoveryService, emitDiscoveryError, lastState, machine } = setupTest();

      machine.start();
      emitDiscoveryError(makeDiscoveryError({ resolution: { type: "prompt", retry } }));
      lastState(ConnectNewDeviceUIStateTypes.DiscoveryError).retry!();
      await flushPromises();

      expect(retry).toHaveBeenCalledTimes(1);
      expect(deviceDiscoveryService.start).toHaveBeenCalledTimes(2);
      expect(deviceDiscoveryService.start).toHaveBeenLastCalledWith({
        ignoreTransportIdentifiers: [],
      });
      lastState(ConnectNewDeviceUIStateTypes.Discovering);
    });

    it("should emit the returned DiscoveryError when the retry fails", async () => {
      const retryError = makeDiscoveryError({ transportId: usbTransport });
      const retry = jest.fn().mockResolvedValue(retryError);
      const { emitDiscoveryError, lastState, machine } = setupTest();

      machine.start();
      emitDiscoveryError(makeDiscoveryError({ resolution: { type: "prompt", retry } }));
      lastState(ConnectNewDeviceUIStateTypes.DiscoveryError).retry!();
      await flushPromises();

      expect(lastState(ConnectNewDeviceUIStateTypes.DiscoveryError).error).toBe(retryError);
    });

    it("should emit an unknown DiscoveryError when the retry throws", async () => {
      const retryFailure = new Error("retry failed");
      const retry = jest.fn().mockRejectedValue(retryFailure);
      const { emitDiscoveryError, lastState, machine } = setupTest();

      machine.start();
      emitDiscoveryError(makeDiscoveryError({ resolution: { type: "prompt", retry } }));
      lastState(ConnectNewDeviceUIStateTypes.DiscoveryError).retry!();
      await flushPromises();

      expect(lastState(ConnectNewDeviceUIStateTypes.DiscoveryError).error).toEqual({
        type: BaseDiscoveryErrorTypes.Unknown,
        error: retryFailure,
      });
    });

    it("should restart discovery without the error transport when the error is ignored during a retry", () => {
      const retry = jest.fn(() => new Promise<true>(() => {}));
      const { deviceDiscoveryService, emitDiscoveryError, lastState, machine } = setupTest();

      machine.start();
      emitDiscoveryError(
        makeDiscoveryError({ transportId: bleTransport, resolution: { type: "prompt", retry } }),
      );
      const discoveryErrorState = lastState(ConnectNewDeviceUIStateTypes.DiscoveryError);
      discoveryErrorState.retry!();
      discoveryErrorState.ignore();

      expect(deviceDiscoveryService.start).toHaveBeenLastCalledWith({
        ignoreTransportIdentifiers: [bleTransport],
      });
      lastState(ConnectNewDeviceUIStateTypes.Discovering);
    });
  });

  describe("Connecting", () => {
    it("should stop discovery and emit Connecting with the selected device when a device is selected", () => {
      const { deviceDiscoveryService, discoverDevices, lastState, machine } = setupTest();

      machine.start();
      discoverDevices([nanoX, stax]);
      select(lastState(ConnectNewDeviceUIStateTypes.Discovering).devices[0]);

      expect(deviceDiscoveryService.stop).toHaveBeenCalledTimes(1);
      expect(lastState(ConnectNewDeviceUIStateTypes.Connecting).device).toEqual(nanoXDevice);
    });

    it("should connect to the latest discovered device when a device is discovered again", () => {
      const { connect, discoverDevices, lastState, machine } = setupTest();
      const renamedNanoX = { ...nanoX, name: "My Nano X" };

      machine.start();
      discoverDevices([nanoX]);
      discoverDevices([]);
      discoverDevices([renamedNanoX]);
      select(lastState(ConnectNewDeviceUIStateTypes.Discovering).devices[0]);

      expect(connect).toHaveBeenCalledWith(expect.objectContaining({ device: renamedNanoX }));
    });

    it("should connect to the selected discovered device without the session refresher", () => {
      const { connect, discoverDevices, lastState, machine } = setupTest();

      machine.start();
      discoverDevices([nanoX, stax]);
      select(lastState(ConnectNewDeviceUIStateTypes.Discovering).devices[1]);

      expect(connect).toHaveBeenCalledWith({
        device: stax,
        sessionRefresherOptions: { isRefresherDisabled: true },
      });
    });

    it("should cancel the device not found delay when a device is selected", () => {
      const setup = setupTest();

      setup.machine.start();
      setup.discoverDevices([nanoX]);
      select(setup.lastState(ConnectNewDeviceUIStateTypes.Discovering).devices[0]);
      jest.advanceTimersByTime(DEFAULT_DEVICE_NOT_FOUND_DELAY);

      setup.lastState(ConnectNewDeviceUIStateTypes.Connecting);
    });

    it("should ignore the selection of a device from a previous state when connecting", () => {
      const { connect, discoverDevices, lastState, machine } = setupTest({
        connect: jest.fn(() => new Promise<string>(() => {})),
      });

      machine.start();
      discoverDevices([nanoX, stax]);
      const { devices } = lastState(ConnectNewDeviceUIStateTypes.Discovering);
      select(devices[0]);
      select(devices[1]);

      expect(connect).toHaveBeenCalledTimes(1);
      expect(lastState(ConnectNewDeviceUIStateTypes.Connecting).device).toEqual(nanoXDevice);
    });

    it("GIVEN the selected device already has a session, WHEN the user selects it, THEN it should reuse that session and start disconnecting the other sessions", async () => {
      // GIVEN
      const setup = setupTest({
        openSessions: [
          makeConnectedDevice({ id: nanoX.id, sessionId: "nano-x-ble-session" }),
          makeConnectedDevice({
            id: nanoX.id,
            transport: usbTransport,
            sessionId: "nano-x-usb-session",
          }),
          makeConnectedDevice({ id: stax.id, sessionId: "stax-session" }),
        ],
      });

      // WHEN
      await connectToNanoX(setup);
      jest.advanceTimersByTime(DEFAULT_SUCCESS_DELAY);

      // THEN
      expect(setup.connect).not.toHaveBeenCalled();
      expect(setup.onConnected).toHaveBeenCalledWith(
        expect.objectContaining({ sessionId: "nano-x-ble-session" }),
      );
      expect(jest.mocked(setup.dmk.disconnect).mock.calls).toEqual([
        [{ sessionId: "nano-x-usb-session" }],
        [{ sessionId: "stax-session" }],
      ]);
    });
  });

  describe("Connected and Done", () => {
    it("should emit Connected without calling onConnected when the connection succeeds", async () => {
      const setup = setupTest();

      await connectToNanoX(setup);

      setup.lastState(ConnectNewDeviceUIStateTypes.Connected);
      expect(setup.onConnected).not.toHaveBeenCalled();
    });

    it("should give the connected device in Connected and Done", async () => {
      const setup = setupTest();

      await connectToNanoX(setup);
      expect(setup.lastState(ConnectNewDeviceUIStateTypes.Connected).device).toEqual(nanoXDevice);
      jest.advanceTimersByTime(DEFAULT_SUCCESS_DELAY);

      expect(setup.lastState(ConnectNewDeviceUIStateTypes.Done).device).toEqual(nanoXDevice);
    });

    it("should stay Connected before the default success delay has elapsed", async () => {
      const setup = setupTest();

      await connectToNanoX(setup);
      jest.advanceTimersByTime(DEFAULT_SUCCESS_DELAY - 1);

      setup.lastState(ConnectNewDeviceUIStateTypes.Connected);
    });

    it("should emit Done when the default success delay has elapsed", async () => {
      const setup = setupTest();

      await connectToNanoX(setup);
      jest.advanceTimersByTime(DEFAULT_SUCCESS_DELAY);

      setup.lastState(ConnectNewDeviceUIStateTypes.Done);
    });

    it("should use the injected success delay when one is given", async () => {
      const setup = setupTest({ successDelay: 300 });

      await connectToNanoX(setup);
      jest.advanceTimersByTime(300);

      setup.lastState(ConnectNewDeviceUIStateTypes.Done);
    });

    it("should go straight to Done without emitting Connected when the success delay is zero", async () => {
      const setup = setupTest({ successDelay: 0 });

      await connectToNanoX(setup);

      setup.lastState(ConnectNewDeviceUIStateTypes.Done);
      expect(setup.states.map(state => state.type)).not.toContain(
        ConnectNewDeviceUIStateTypes.Connected,
      );
    });

    it("should call onConnected once when the success delay is zero", async () => {
      const setup = setupTest({ successDelay: 0 });

      await connectToNanoX(setup);

      expect(setup.onConnected).toHaveBeenCalledTimes(1);
    });

    it("should call onConnected once with the connection result when Done", async () => {
      const connectedDevice = makeConnectedDevice();
      const setup = setupTest({ connectedDevice });

      await connectToNanoX(setup);
      jest.advanceTimersByTime(DEFAULT_SUCCESS_DELAY);

      expect(setup.dmk.getConnectedDevice).toHaveBeenCalledWith({ sessionId: "session-id" });
      expect(setup.onConnected).toHaveBeenCalledTimes(1);
      expect(setup.onConnected).toHaveBeenCalledWith({
        dmk: setup.dmk,
        sessionId: "session-id",
        connectedDevice,
        compatDeviceId: connectedDevice.id,
        compatDeviceName: connectedDevice.name,
        compatDeviceWired: false,
      });
    });

    it("should build the compat device id with the injected builder when one is given", async () => {
      const connectedDevice = makeConnectedDevice({ id: "usb_1002", type: "USB" });
      const buildCompatDeviceId = jest.fn(() => "custom-compat-id");
      const setup = setupTest({ connectedDevice, buildCompatDeviceId });

      await connectToNanoX(setup);
      jest.advanceTimersByTime(DEFAULT_SUCCESS_DELAY);

      expect(buildCompatDeviceId).toHaveBeenCalledWith(connectedDevice);
      expect(setup.onConnected).toHaveBeenCalledWith(
        expect.objectContaining({ compatDeviceId: "custom-compat-id", compatDeviceWired: true }),
      );
    });

    it("should emit nothing after Done when more time passes", async () => {
      const setup = setupTest();

      await connectToNanoX(setup);
      jest.advanceTimersByTime(DEFAULT_SUCCESS_DELAY);
      const statesCountAtDone = setup.states.length;
      jest.advanceTimersByTime(DEFAULT_DEVICE_NOT_FOUND_DELAY + DEFAULT_SUCCESS_DELAY);

      expect(setup.states).toHaveLength(statesCountAtDone);
      expect(setup.onConnected).toHaveBeenCalledTimes(1);
    });
  });

  describe("Auto-connect", () => {
    it("GIVEN auto-connect, WHEN the first result has one device, THEN it should connect to it without emitting it", async () => {
      // GIVEN
      const { connect, discoverDevices, lastState, machine, states } = setupTest({
        autoConnect: true,
      });
      machine.start();

      // WHEN
      discoverDevices([nanoX]);
      await flushPromises();

      // THEN
      expect(connect).toHaveBeenCalledWith(expect.objectContaining({ device: nanoX }));
      expect(lastState(ConnectNewDeviceUIStateTypes.Connected).device).toEqual(nanoXDevice);
      expect(
        states.filter(
          state => state.type === ConnectNewDeviceUIStateTypes.Discovering && state.devices.length,
        ),
      ).toEqual([]);
    });

    it("GIVEN auto-connect, WHEN the first result has two devices, THEN it should emit the list and not connect", async () => {
      // GIVEN
      const { connect, discoverDevices, lastState, machine } = setupTest({ autoConnect: true });
      machine.start();

      // WHEN
      discoverDevices([nanoX, stax]);
      await flushPromises();

      // THEN
      expect(connect).not.toHaveBeenCalled();
      expect(lastState(ConnectNewDeviceUIStateTypes.Discovering).devices).toHaveLength(2);
    });

    it("GIVEN auto-connect and a first result with two devices, WHEN one device leaves, THEN it should not connect to the other one", async () => {
      // GIVEN
      const { connect, discoverDevices, lastState, machine } = setupTest({ autoConnect: true });
      machine.start();
      discoverDevices([nanoX, stax]);

      // WHEN
      discoverDevices([stax]);
      await flushPromises();

      // THEN
      expect(connect).not.toHaveBeenCalled();
      expect(
        lastState(ConnectNewDeviceUIStateTypes.Discovering).devices.filter(
          ({ isAvailable }) => isAvailable,
        ),
      ).toHaveLength(1);
    });

    it("GIVEN auto-connect, WHEN the first results are empty and a device is then discovered, THEN it should connect to it", async () => {
      // GIVEN
      const { connect, discoverDevices, machine } = setupTest({ autoConnect: true });
      machine.start();
      discoverDevices([]);

      // WHEN
      discoverDevices([nanoX]);
      await flushPromises();

      // THEN
      expect(connect).toHaveBeenCalledWith(expect.objectContaining({ device: nanoX }));
    });

    it("GIVEN auto-connect and a device already discovered, WHEN the machine starts, THEN it should connect to it", async () => {
      // GIVEN
      const { connect, machine } = setupTest({
        autoConnect: true,
        alreadyDiscoveredDevices: [nanoX],
      });

      // WHEN
      machine.start();
      await flushPromises();

      // THEN
      expect(connect).toHaveBeenCalledWith(expect.objectContaining({ device: nanoX }));
    });

    it("GIVEN auto-connect and a filter that hides a device, WHEN the first result has it and one shown device, THEN it should connect to the shown device", async () => {
      // GIVEN
      const hideStax: ConnectNewDeviceFilterListedDevices = listedDevices =>
        listedDevices.filter(({ discoveredDevice }) => discoveredDevice.id !== stax.id);
      const { connect, discoverDevices, machine } = setupTest({
        autoConnect: true,
        filterListedDevices: hideStax,
      });
      machine.start();

      // WHEN
      discoverDevices([stax, nanoX]);
      await flushPromises();

      // THEN
      expect(connect).toHaveBeenCalledWith(expect.objectContaining({ device: nanoX }));
    });

    it("GIVEN no auto-connect input, WHEN the first result has one device, THEN it should emit it and not connect", async () => {
      // GIVEN
      const { connect, discoverDevices, lastState, machine } = setupTest();
      machine.start();

      // WHEN
      discoverDevices([nanoX]);
      await flushPromises();

      // THEN
      expect(connect).not.toHaveBeenCalled();
      expect(lastState(ConnectNewDeviceUIStateTypes.Discovering).devices).toHaveLength(1);
    });

    it("GIVEN an auto-connection that failed, WHEN the user closes the error, THEN it should list the device and not connect again", async () => {
      // GIVEN
      const connect = jest.fn().mockRejectedValue(new Error("connection failed"));
      const { discoverDevices, lastState, machine } = setupTest({ autoConnect: true, connect });
      machine.start();
      discoverDevices([nanoX]);
      await flushPromises();

      // WHEN
      lastState(ConnectNewDeviceUIStateTypes.ConnectionError).close();
      discoverDevices([nanoX]);
      await flushPromises();

      // THEN
      expect(connect).toHaveBeenCalledTimes(1);
      expect(lastState(ConnectNewDeviceUIStateTypes.Discovering).devices).toHaveLength(1);
    });

    it("GIVEN an auto-connection, WHEN a second device appears while it connects, THEN it should keep the running connection", async () => {
      // GIVEN
      let resolveConnect: (sessionId: string) => void = () => undefined;
      const connect = jest.fn(() => new Promise<string>(resolve => (resolveConnect = resolve)));
      const { discoverDevices, lastState, machine } = setupTest({ autoConnect: true, connect });
      machine.start();
      discoverDevices([nanoX]);

      // WHEN
      discoverDevices([nanoX, stax]);
      resolveConnect("session-id");
      await flushPromises();

      // THEN
      expect(connect).toHaveBeenCalledTimes(1);
      expect(lastState(ConnectNewDeviceUIStateTypes.Connected).device).toEqual(nanoXDevice);
    });

    it("GIVEN auto-connect and a discovery error, WHEN the user ignores it and one device is discovered, THEN it should connect to it", async () => {
      // GIVEN
      const { connect, discoverDevices, emitDiscoveryError, lastState, machine } = setupTest({
        autoConnect: true,
      });
      machine.start();
      emitDiscoveryError(makeDiscoveryError());

      // WHEN
      lastState(ConnectNewDeviceUIStateTypes.DiscoveryError).ignore();
      discoverDevices([nanoX]);
      await flushPromises();

      // THEN
      expect(connect).toHaveBeenCalledWith(expect.objectContaining({ device: nanoX }));
    });
  });

  describe("Connection errors", () => {
    const connectionFailure = new Error("connection failed");

    it("should emit an unknown ConnectionError for the selected device when the connection fails", async () => {
      const setup = setupTest({ connect: jest.fn().mockRejectedValue(connectionFailure) });

      await connectToNanoX(setup);

      const connectionErrorState = setup.lastState(ConnectNewDeviceUIStateTypes.ConnectionError);
      expect(connectionErrorState.error).toEqual({
        type: BaseConnectionErrorTypes.Unknown,
        error: connectionFailure,
      });
      expect(connectionErrorState.device).toEqual(nanoXDevice);
    });

    it.each(["ble-pairing-refused", "ble-pairing-peer-removed-pairing"])(
      "should emit the mapped %s ConnectionError with retry and ignore when the connection fails",
      async mappedErrorType => {
        const mapConnectionError = jest.fn((): BaseConnectionError => ({ type: mappedErrorType }));
        const setup = setupTest({
          connect: jest.fn().mockRejectedValue(connectionFailure),
          mapConnectionError,
        });

        await connectToNanoX(setup);

        expect(mapConnectionError).toHaveBeenCalledWith(connectionFailure);
        expect(setup.lastState(ConnectNewDeviceUIStateTypes.ConnectionError)).toEqual({
          type: ConnectNewDeviceUIStateTypes.ConnectionError,
          error: { type: mappedErrorType },
          device: nanoXDevice,
          retry: expect.any(Function),
          ignore: expect.any(Function),
          close: expect.any(Function),
        });
      },
    );

    it("should connect again to the same device without restarting discovery when the ConnectionError is retried", async () => {
      const connect = jest.fn().mockRejectedValueOnce(connectionFailure).mockResolvedValue("s-2");
      const setup = setupTest({ connect });

      await connectToNanoX(setup);
      setup.lastState(ConnectNewDeviceUIStateTypes.ConnectionError).retry();
      expect(setup.lastState(ConnectNewDeviceUIStateTypes.Connecting).device).toEqual(nanoXDevice);
      await flushPromises();

      expect(connect).toHaveBeenCalledTimes(2);
      expect(connect).toHaveBeenLastCalledWith(expect.objectContaining({ device: nanoX }));
      expect(setup.deviceDiscoveryService.start).toHaveBeenCalledTimes(1);
      setup.lastState(ConnectNewDeviceUIStateTypes.Connected);
    });

    it("should start discovery again with an empty list when the ConnectionError is ignored", async () => {
      const setup = setupTest({ connect: jest.fn().mockRejectedValue(connectionFailure) });

      await connectToNanoX(setup);
      setup.lastState(ConnectNewDeviceUIStateTypes.ConnectionError).ignore();

      expect(setup.deviceDiscoveryService.start).toHaveBeenCalledTimes(2);
      expect(setup.deviceDiscoveryService.start).toHaveBeenLastCalledWith({
        ignoreTransportIdentifiers: [],
      });
      expect(setup.lastState(ConnectNewDeviceUIStateTypes.Discovering)).toEqual({
        type: ConnectNewDeviceUIStateTypes.Discovering,
        devices: [],
        scanningTransports: [bleTransport, usbTransport],
        showDeviceNotFound: false,
      });
    });

    it("should list only the devices of the new discovery when the ConnectionError is ignored", async () => {
      const setup = setupTest({ connect: jest.fn().mockRejectedValue(connectionFailure) });

      await connectToNanoX(setup);
      setup.lastState(ConnectNewDeviceUIStateTypes.ConnectionError).ignore();
      setup.discoverDevices([stax]);

      expect(setup.lastState(ConnectNewDeviceUIStateTypes.Discovering).devices).toEqual([
        expect.objectContaining({ device: expect.objectContaining({ id: "stax-id" }) }),
      ]);
    });

    it("should connect to another device selected after the ConnectionError is ignored", async () => {
      const connect = jest.fn().mockRejectedValueOnce(connectionFailure).mockResolvedValue("s-2");
      const setup = setupTest({ connect });

      await connectToNanoX(setup);
      setup.lastState(ConnectNewDeviceUIStateTypes.ConnectionError).ignore();
      setup.discoverDevices([stax]);
      select(setup.lastState(ConnectNewDeviceUIStateTypes.Discovering).devices[0]);
      await flushPromises();

      expect(connect).toHaveBeenCalledTimes(2);
      expect(connect).toHaveBeenLastCalledWith(expect.objectContaining({ device: stax }));
      setup.lastState(ConnectNewDeviceUIStateTypes.Connected);
    });

    it("should keep skipping the ignored transports when the ConnectionError is ignored", async () => {
      const setup = setupTest({ connect: jest.fn().mockRejectedValue(connectionFailure) });

      setup.machine.start();
      setup.emitDiscoveryError(makeDiscoveryError({ transportId: usbTransport }));
      setup.lastState(ConnectNewDeviceUIStateTypes.DiscoveryError).ignore();
      setup.discoverDevices([nanoX]);
      select(setup.lastState(ConnectNewDeviceUIStateTypes.Discovering).devices[0]);
      await flushPromises();
      setup.lastState(ConnectNewDeviceUIStateTypes.ConnectionError).ignore();

      expect(setup.deviceDiscoveryService.start).toHaveBeenLastCalledWith({
        ignoreTransportIdentifiers: [usbTransport],
      });
      expect(setup.lastState(ConnectNewDeviceUIStateTypes.Discovering).scanningTransports).toEqual([
        bleTransport,
      ]);
    });

    it("should not call onConnected when the ConnectionError is ignored", async () => {
      const setup = setupTest({ connect: jest.fn().mockRejectedValue(connectionFailure) });

      await connectToNanoX(setup);
      setup.lastState(ConnectNewDeviceUIStateTypes.ConnectionError).ignore();
      jest.advanceTimersByTime(DEFAULT_DEVICE_NOT_FOUND_DELAY + DEFAULT_SUCCESS_DELAY);

      expect(setup.onConnected).not.toHaveBeenCalled();
    });
  });

  describe("Closing error sheets", () => {
    const connectionFailure = new Error("connection failed");

    it("should emit Terminated when a DiscoveryError is closed", () => {
      const { emitDiscoveryError, lastState, machine } = setupTest();

      machine.start();
      emitDiscoveryError(makeDiscoveryError());
      lastState(ConnectNewDeviceUIStateTypes.DiscoveryError).close();

      lastState(ConnectNewDeviceUIStateTypes.Terminated);
    });

    it("should call onClose once when a DiscoveryError is closed", () => {
      const { emitDiscoveryError, lastState, machine, onClose } = setupTest();

      machine.start();
      emitDiscoveryError(makeDiscoveryError());
      lastState(ConnectNewDeviceUIStateTypes.DiscoveryError).close();

      expect(onClose).toHaveBeenCalledTimes(1);
    });

    it("should emit Terminated before calling onClose when a DiscoveryError is closed", () => {
      const { emitDiscoveryError, lastState, machine, onClose, states } = setupTest();
      const stateTypesWhenClosed: Array<string> = [];
      onClose.mockImplementation(() =>
        states.forEach(state => stateTypesWhenClosed.push(state.type)),
      );

      machine.start();
      emitDiscoveryError(makeDiscoveryError());
      lastState(ConnectNewDeviceUIStateTypes.DiscoveryError).close();

      expect(stateTypesWhenClosed[stateTypesWhenClosed.length - 1]).toBe(
        ConnectNewDeviceUIStateTypes.Terminated,
      );
    });

    it("should not start discovery again when a DiscoveryError is closed", () => {
      const { deviceDiscoveryService, emitDiscoveryError, lastState, machine } = setupTest();

      machine.start();
      emitDiscoveryError(makeDiscoveryError());
      lastState(ConnectNewDeviceUIStateTypes.DiscoveryError).close();

      expect(deviceDiscoveryService.start).toHaveBeenCalledTimes(1);
    });

    it("should emit Terminated and call onClose when a DiscoveryError is closed during a retry", () => {
      const retry = jest.fn(() => new Promise<true>(() => {}));
      const { emitDiscoveryError, lastState, machine, onClose } = setupTest();

      machine.start();
      emitDiscoveryError(makeDiscoveryError({ resolution: { type: "prompt", retry } }));
      const discoveryErrorState = lastState(ConnectNewDeviceUIStateTypes.DiscoveryError);
      discoveryErrorState.retry!();
      discoveryErrorState.close();

      lastState(ConnectNewDeviceUIStateTypes.Terminated);
      expect(onClose).toHaveBeenCalledTimes(1);
    });

    it("should ignore the retry result when a DiscoveryError is closed during a retry", async () => {
      let resolveRetry: (result: true) => void = () => {};
      const retry = jest.fn(
        () =>
          new Promise<true>(resolve => {
            resolveRetry = resolve;
          }),
      );
      const { deviceDiscoveryService, emitDiscoveryError, lastState, machine } = setupTest();

      machine.start();
      emitDiscoveryError(makeDiscoveryError({ resolution: { type: "prompt", retry } }));
      const discoveryErrorState = lastState(ConnectNewDeviceUIStateTypes.DiscoveryError);
      discoveryErrorState.retry!();
      discoveryErrorState.close();
      resolveRetry(true);
      await flushPromises();

      lastState(ConnectNewDeviceUIStateTypes.Terminated);
      expect(deviceDiscoveryService.start).toHaveBeenCalledTimes(1);
    });

    it("should do nothing when a DiscoveryError is closed after it was ignored", () => {
      const { emitDiscoveryError, lastState, machine, onClose } = setupTest();

      machine.start();
      emitDiscoveryError(makeDiscoveryError());
      const discoveryErrorState = lastState(ConnectNewDeviceUIStateTypes.DiscoveryError);
      discoveryErrorState.ignore();
      discoveryErrorState.close();

      lastState(ConnectNewDeviceUIStateTypes.Discovering);
      expect(onClose).not.toHaveBeenCalled();
    });

    it("should start discovery again with an empty list when a ConnectionError is closed", async () => {
      const setup = setupTest({ connect: jest.fn().mockRejectedValue(connectionFailure) });

      await connectToNanoX(setup);
      setup.lastState(ConnectNewDeviceUIStateTypes.ConnectionError).close();

      expect(setup.deviceDiscoveryService.start).toHaveBeenCalledTimes(2);
      expect(setup.lastState(ConnectNewDeviceUIStateTypes.Discovering).devices).toEqual([]);
    });

    it("should not call onClose when a ConnectionError is closed", async () => {
      const setup = setupTest({ connect: jest.fn().mockRejectedValue(connectionFailure) });

      await connectToNanoX(setup);
      setup.lastState(ConnectNewDeviceUIStateTypes.ConnectionError).close();

      expect(setup.onClose).not.toHaveBeenCalled();
    });

    it("should do nothing when a ConnectionError is closed after it was retried", async () => {
      const connect = jest
        .fn()
        .mockRejectedValueOnce(connectionFailure)
        .mockReturnValue(new Promise<string>(() => {}));
      const setup = setupTest({ connect });

      await connectToNanoX(setup);
      const connectionErrorState = setup.lastState(ConnectNewDeviceUIStateTypes.ConnectionError);
      connectionErrorState.retry();
      connectionErrorState.close();

      setup.lastState(ConnectNewDeviceUIStateTypes.Connecting);
      expect(setup.deviceDiscoveryService.start).toHaveBeenCalledTimes(1);
    });
  });

  describe("stop", () => {
    const connectAfterStop = () => {
      let resolveConnect: (sessionId: string) => void = () => {};
      const connect = jest.fn(
        () =>
          new Promise<string>(resolve => {
            resolveConnect = resolve;
          }),
      );
      return { connect, resolveConnect: (sessionId: string) => resolveConnect(sessionId) };
    };

    it("should not call onConnected when the connection succeeds after the machine is stopped", async () => {
      const { connect, resolveConnect } = connectAfterStop();
      const setup = setupTest({ connect });

      await connectToNanoX(setup);
      setup.machine.stop();
      resolveConnect("late-session-id");
      await flushPromises();
      jest.advanceTimersByTime(DEFAULT_SUCCESS_DELAY);

      expect(setup.onConnected).not.toHaveBeenCalled();
    });

    it("should stop discovery once when the machine is stopped twice while discovering", () => {
      const { deviceDiscoveryService, machine } = setupTest();

      machine.start();
      machine.stop();
      machine.stop();

      expect(deviceDiscoveryService.stop).toHaveBeenCalledTimes(1);
    });

    it("should not call onClose when the machine is stopped", () => {
      const { emitDiscoveryError, machine, onClose } = setupTest();

      machine.start();
      emitDiscoveryError(makeDiscoveryError());
      machine.stop();

      expect(onClose).not.toHaveBeenCalled();
    });

    it("should emit no state when the machine is stopped while discovering", () => {
      const { machine, states } = setupTest();

      machine.start();
      const statesCountBeforeStop = states.length;
      machine.stop();

      expect(states).toHaveLength(statesCountBeforeStop);
    });

    it("should stop discovery when the machine is stopped while discovering", () => {
      const { deviceDiscoveryService, machine } = setupTest();

      machine.start();
      machine.stop();

      expect(deviceDiscoveryService.stop).toHaveBeenCalledTimes(1);
    });

    it("should not stop discovery again when the machine is stopped after discovery has stopped", () => {
      const { deviceDiscoveryService, emitDiscoveryError, machine } = setupTest();

      machine.start();
      emitDiscoveryError(makeDiscoveryError());
      machine.stop();

      expect(deviceDiscoveryService.stop).toHaveBeenCalledTimes(1);
    });

    it("should not reach Done or call onConnected when the machine is stopped while Connected", async () => {
      const setup = setupTest();

      await connectToNanoX(setup);
      setup.machine.stop();
      jest.advanceTimersByTime(DEFAULT_SUCCESS_DELAY);

      setup.lastState(ConnectNewDeviceUIStateTypes.Connected);
      expect(setup.onConnected).not.toHaveBeenCalled();
    });

    it("should ignore discovered devices when the machine is stopped", () => {
      const { discoverDevices, machine, states } = setupTest();

      machine.start();
      machine.stop();
      const statesCountAtStop = states.length;
      discoverDevices([nanoX]);

      expect(states).toHaveLength(statesCountAtStop);
    });
  });

  describe("Embedded mode", () => {
    const setupEmbeddedTest = (options: Omit<SetupTestOptions, "embedded"> = {}) =>
      setupTest({ ...options, embedded: true });

    const startParentScan = ({
      deviceDiscoveryService,
    }: Pick<ReturnType<typeof setupTest>, "deviceDiscoveryService">) => {
      deviceDiscoveryService.start({ ignoreTransportIdentifiers: [usbTransport] });
      deviceDiscoveryService.start.mockClear();
    };

    it("should not stop the discovery service when the machine is stopped while discovering", () => {
      const { deviceDiscoveryService, machine } = setupEmbeddedTest();

      machine.start();
      machine.stop();

      expect(deviceDiscoveryService.stop).not.toHaveBeenCalled();
      expect(deviceDiscoveryService.isRunning).toBe(true);
    });

    it("should neither start nor stop the discovery service when the parent already scans", () => {
      const setup = setupEmbeddedTest();
      startParentScan(setup);

      setup.machine.start();
      const { scanningTransports } = setup.lastState(ConnectNewDeviceUIStateTypes.Discovering);
      setup.machine.stop();

      expect(setup.deviceDiscoveryService.start).not.toHaveBeenCalled();
      expect(setup.deviceDiscoveryService.stop).not.toHaveBeenCalled();
      expect(scanningTransports).toEqual([bleTransport]);
      expect(setup.deviceDiscoveryService.ignoredTransportIds).toEqual([usbTransport]);
    });

    it("should list the devices that the parent already discovered", () => {
      const setup = setupEmbeddedTest({ alreadyDiscoveredDevices: [nanoX] });
      startParentScan(setup);

      setup.machine.start();

      expect(
        setup
          .lastState(ConnectNewDeviceUIStateTypes.Discovering)
          .devices.map(({ device }) => device.id),
      ).toEqual([nanoX.id]);
    });

    it("should restart discovery without the error transport when a DiscoveryError is closed", () => {
      const { deviceDiscoveryService, emitDiscoveryError, lastState, machine } =
        setupEmbeddedTest();

      machine.start();
      emitDiscoveryError(makeDiscoveryError({ transportId: bleTransport }));
      lastState(ConnectNewDeviceUIStateTypes.DiscoveryError).close();

      expect(deviceDiscoveryService.start).toHaveBeenLastCalledWith({
        ignoreTransportIdentifiers: [bleTransport],
      });
      expect(lastState(ConnectNewDeviceUIStateTypes.Discovering).scanningTransports).toEqual([
        usbTransport,
      ]);
    });

    it("should neither emit Terminated nor call onClose when a DiscoveryError is closed", () => {
      const { emitDiscoveryError, lastState, machine, onClose, states } = setupEmbeddedTest();

      machine.start();
      emitDiscoveryError(makeDiscoveryError());
      lastState(ConnectNewDeviceUIStateTypes.DiscoveryError).close();

      expect(states.map(state => state.type)).not.toContain(
        ConnectNewDeviceUIStateTypes.Terminated,
      );
      expect(onClose).not.toHaveBeenCalled();
    });

    it("should restart discovery without the error transport when a DiscoveryError is closed during a retry", () => {
      const retry = jest.fn(() => new Promise<true>(() => {}));
      const { deviceDiscoveryService, emitDiscoveryError, lastState, machine, onClose } =
        setupEmbeddedTest();

      machine.start();
      emitDiscoveryError(
        makeDiscoveryError({ transportId: bleTransport, resolution: { type: "prompt", retry } }),
      );
      const discoveryErrorState = lastState(ConnectNewDeviceUIStateTypes.DiscoveryError);
      discoveryErrorState.retry!();
      discoveryErrorState.close();

      expect(deviceDiscoveryService.start).toHaveBeenLastCalledWith({
        ignoreTransportIdentifiers: [bleTransport],
      });
      lastState(ConnectNewDeviceUIStateTypes.Discovering);
      expect(onClose).not.toHaveBeenCalled();
    });

    it("should stop discovery when a device is selected", () => {
      const { deviceDiscoveryService, discoverDevices, lastState, machine } = setupEmbeddedTest();

      machine.start();
      discoverDevices([nanoX]);
      select(lastState(ConnectNewDeviceUIStateTypes.Discovering).devices[0]);

      expect(deviceDiscoveryService.stop).toHaveBeenCalledTimes(1);
      lastState(ConnectNewDeviceUIStateTypes.Connecting);
    });

    it("should neither disconnect the session nor call onConnected when the connection succeeds after the machine is stopped", async () => {
      let resolveConnect: (sessionId: string) => void = () => {};
      const connect = jest.fn(
        () =>
          new Promise<string>(resolve => {
            resolveConnect = resolve;
          }),
      );
      const setup = setupEmbeddedTest({ connect });

      await connectToNanoX(setup);
      setup.machine.stop();
      resolveConnect("late-session-id");
      await flushPromises();
      jest.advanceTimersByTime(DEFAULT_SUCCESS_DELAY);

      expect(setup.dmk.disconnect).not.toHaveBeenCalled();
      expect(setup.onConnected).not.toHaveBeenCalled();
    });

    it("should neither disconnect the session nor call onConnected when the machine is stopped during the success delay", async () => {
      const setup = setupEmbeddedTest();

      await connectToNanoX(setup);
      setup.machine.stop();
      jest.advanceTimersByTime(DEFAULT_SUCCESS_DELAY);

      expect(setup.dmk.disconnect).not.toHaveBeenCalled();
      expect(setup.onConnected).not.toHaveBeenCalled();
    });

    it("should send the error to the observer without stopping the discovery service when an action fails", () => {
      const error = new Error("getDiscoveredDeviceKey failed");
      const { deviceDiscoveryService, discoverDevices, machine, observer } = setupEmbeddedTest({
        getDiscoveredDeviceKey: () => {
          throw error;
        },
      });

      machine.start();
      discoverDevices([nanoX]);
      // XState throws an unhandled error from a timer.
      jest.runOnlyPendingTimers();

      expect(observer.error).toHaveBeenCalledTimes(1);
      expect(observer.error).toHaveBeenCalledWith(error);
      expect(deviceDiscoveryService.stop).not.toHaveBeenCalled();
    });
  });
});
