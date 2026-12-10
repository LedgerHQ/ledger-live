import type { DeviceManagementKit } from "@ledgerhq/device-management-kit";
import { DeviceModelId } from "@ledgerhq/types-devices";

import { connectDeviceUseCase, type ConnectDeviceUseCaseInput } from "./connectDeviceUseCase";
import { ConnectDeviceUIStateTypes, type ConnectDeviceUIState, type KnownDevice } from "./types";
import { BaseConnectionErrorTypes } from "../deviceConnectivity/types";
import { createFakeDeviceDiscoveryService } from "../deviceConnectivity/discoveryService/__test-utils__/createFakeDeviceDiscoveryService";

// Test helpers
const knownDevice: KnownDevice = {
  transport: "RN_BLE",
  deviceModelId: DeviceModelId.nanoX,
  id: "known-device-a",
  name: "Ledger Nano X",
};

type SetupTestOptions = {
  readonly knownDevices?: Array<KnownDevice>;
  readonly acceptedDeviceModelIds?: Array<DeviceModelId>;
};

const setupTest = ({
  acceptedDeviceModelIds,
  knownDevices = [knownDevice],
}: SetupTestOptions = {}) => {
  const deviceDiscoveryService = createFakeDeviceDiscoveryService();

  const dmk = {
    listConnectedDevices: jest.fn(() => []),
  } as unknown as DeviceManagementKit;

  const input = {} as ConnectDeviceUseCaseInput;
  input.knownDevices = knownDevices;
  input.acceptedDeviceModelIds = acceptedDeviceModelIds;
  input.dmk = dmk;
  input.deviceDiscoveryService = deviceDiscoveryService;
  input.matchDiscoveredDevices = jest.fn(() => []);
  input.mapConnectionError = jest.fn(error => ({ type: BaseConnectionErrorTypes.Unknown, error }));
  input.onConnected = jest.fn();

  return {
    deviceDiscoveryService,
    input,
  };
};

// Tests
describe("connectDeviceUseCase", () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.clearAllMocks();
    jest.useRealTimers();
  });

  it("should create and start the state machine only when subscribed", () => {
    // Arrange
    const { deviceDiscoveryService, input } = setupTest();
    const states: Array<ConnectDeviceUIState> = [];

    //Act
    const observable = connectDeviceUseCase(input);
    const subscription = observable.subscribe(state => states.push(state));

    //Assert
    expect(deviceDiscoveryService.start).toHaveBeenCalled();
    expect(states).toHaveLength(1);
    expect(states[0]).toEqual({
      type: ConnectDeviceUIStateTypes.WaitingForSelectedDevice,
      device: knownDevice,
    });

    subscription.unsubscribe();
  });

  it("should forward UI states through the subscriber observer", () => {
    // Arrange
    const { input } = setupTest({ knownDevices: [] });
    const states: Array<ConnectDeviceUIState> = [];

    //Act
    const subscription = connectDeviceUseCase(input).subscribe(state => states.push(state));

    //Assert
    expect(states).toEqual([{ type: ConnectDeviceUIStateTypes.NoKnownDevice }]);

    subscription.unsubscribe();
  });

  it("should stop the state machine when unsubscribed", () => {
    // Arrange
    const { deviceDiscoveryService, input } = setupTest();

    //Act
    const subscription = connectDeviceUseCase(input).subscribe();

    subscription.unsubscribe();

    //Assert
    expect(deviceDiscoveryService.stop).toHaveBeenCalledTimes(1);
  });

  it("should emit a terminal UnknownError UI state when an unexpected error escapes the inner state machine", () => {
    // Arrange
    const { input } = setupTest();
    const thrown = new Error("boom");
    (input.dmk.listConnectedDevices as jest.Mock).mockImplementationOnce(() => {
      throw thrown;
    });
    const states: Array<ConnectDeviceUIState> = [];
    const errorHandler = jest.fn();
    const completeHandler = jest.fn();

    //Act
    const subscription = connectDeviceUseCase(input).subscribe({
      next: state => states.push(state),
      error: errorHandler,
      complete: completeHandler,
    });

    //Assert
    expect(states).toEqual([{ type: ConnectDeviceUIStateTypes.UnknownError, error: thrown }]);
    expect(errorHandler).not.toHaveBeenCalled();
    expect(completeHandler).toHaveBeenCalledTimes(1);

    subscription.unsubscribe();
  });

  it("should not take a connected session the host does not accept", () => {
    // Arrange
    const { input } = setupTest();
    input.dmk = {
      listConnectedDevices: jest.fn(() => [{ sessionId: "unrelated-session" }]),
      getConnectedDevice: jest.fn(() => ({ id: "device-id", name: "Ledger Nano X", type: "BLE" })),
    } as unknown as DeviceManagementKit;
    input.canReuseConnectedSession = jest.fn(() => false);
    const states: Array<ConnectDeviceUIState> = [];

    // Act
    const subscription = connectDeviceUseCase(input).subscribe(state => states.push(state));
    jest.runOnlyPendingTimers();

    // Assert
    expect(input.canReuseConnectedSession).toHaveBeenCalledWith({ sessionId: "unrelated-session" });
    expect(states).not.toContainEqual({ type: ConnectDeviceUIStateTypes.Connected });
    expect(input.onConnected).not.toHaveBeenCalled();

    subscription.unsubscribe();
  });

  it("should take a connected session the host accepts", () => {
    // Arrange
    const { input } = setupTest();
    input.dmk = {
      listConnectedDevices: jest.fn(() => [{ sessionId: "session-id" }]),
      getConnectedDevice: jest.fn(() => ({ id: "device-id", name: "Ledger Nano X", type: "BLE" })),
    } as unknown as DeviceManagementKit;
    input.canReuseConnectedSession = jest.fn(() => true);
    const states: Array<ConnectDeviceUIState> = [];

    // Act
    const subscription = connectDeviceUseCase(input).subscribe(state => states.push(state));
    jest.runOnlyPendingTimers();

    // Assert
    expect(states).toContainEqual({ type: ConnectDeviceUIStateTypes.Connected });

    subscription.unsubscribe();
  });

  it("should emit UnknownError when onConnected throws", () => {
    // Arrange
    const { input } = setupTest();
    const error = new Error("onConnected failed");
    input.dmk = {
      listConnectedDevices: jest.fn(() => [{ sessionId: "session-id" }]),
      getConnectedDevice: jest.fn(() => ({ id: "device-id", name: "Ledger Nano X", type: "BLE" })),
    } as unknown as DeviceManagementKit;
    input.onConnected = () => {
      throw error;
    };
    const states: Array<ConnectDeviceUIState> = [];

    // Act
    const subscription = connectDeviceUseCase(input).subscribe(state => states.push(state));
    // XState throws an unhandled error from a timer.
    jest.runOnlyPendingTimers();

    // Assert
    expect(states).toEqual([
      { type: ConnectDeviceUIStateTypes.Connected },
      { type: ConnectDeviceUIStateTypes.UnknownError, error },
    ]);

    subscription.unsubscribe();
  });

  it("should emit UnknownError when discovery fails to start", () => {
    // Arrange
    const { deviceDiscoveryService, input } = setupTest();
    const error = new Error("start failed");
    deviceDiscoveryService.start.mockImplementation(() => {
      throw error;
    });
    const states: Array<ConnectDeviceUIState> = [];

    // Act
    const subscription = connectDeviceUseCase(input).subscribe(state => states.push(state));
    // XState throws an unhandled error from a timer.
    jest.runOnlyPendingTimers();

    // Assert
    expect(states).toEqual([{ type: ConnectDeviceUIStateTypes.UnknownError, error }]);

    subscription.unsubscribe();
  });

  it("should filter known devices by accepted device models", () => {
    // Arrange
    const rejectedKnownDevice: KnownDevice = {
      transport: "RN_BLE",
      deviceModelId: DeviceModelId.nanoSP,
      id: "known-device-b",
      name: "Ledger Nano S Plus",
    };
    const { input } = setupTest({
      knownDevices: [knownDevice, rejectedKnownDevice],
      acceptedDeviceModelIds: [DeviceModelId.nanoX],
    });
    const states: Array<ConnectDeviceUIState> = [];

    // Act
    const subscription = connectDeviceUseCase(input).subscribe(state => states.push(state));

    // Assert
    expect(states[0]).toEqual({
      type: ConnectDeviceUIStateTypes.WaitingForSelectedDevice,
      device: knownDevice,
    });

    subscription.unsubscribe();
  });
});
