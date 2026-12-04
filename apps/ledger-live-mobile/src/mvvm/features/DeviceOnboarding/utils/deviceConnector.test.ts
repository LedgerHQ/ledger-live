import type { DeviceManagementKit } from "@ledgerhq/device-management-kit";
import { DeviceModelId } from "@ledgerhq/device-management-kit";
import type { DeviceOnboardingConnectionEvent } from "@features/platform-device-onboarding";
import { connectDevice, ConnectDeviceUIStateTypes } from "@ledgerhq/live-dmk-mobile";
import type { DeviceConnectionResult, KnownDevice } from "@ledgerhq/live-dmk-shared";
import { Subject } from "rxjs";
import { createDeviceOnboardingConnector, toOnboardingConnection } from "./deviceConnector";
import { knownStax } from "LLM/features/DeviceOnboarding/testing/testDevice";

jest.mock("@ledgerhq/live-dmk-mobile", () => ({
  ...jest.requireActual<typeof import("@ledgerhq/live-dmk-mobile")>("@ledgerhq/live-dmk-mobile"),
  connectDevice: jest.fn(),
}));

type ConnectOptions = Parameters<typeof connectDevice>[0];
type UiState = Parameters<
  NonNullable<Parameters<ReturnType<typeof connectDevice>["subscribe"]>[0]>
>[0];

const mockedConnectDevice = jest.mocked(connectDevice);
const disconnect = jest.fn(async () => undefined);
const dmk = { disconnect } as unknown as DeviceManagementKit;
const otherKnownDevice: KnownDevice = { ...knownStax, id: "other-id", name: "Ledger Stax 9F9F" };

const connectionResult = {
  dmk,
  sessionId: "session-1",
  connectedDevice: { name: "Ledger Stax", modelId: DeviceModelId.STAX },
  compatDeviceId: "device-id",
  compatDeviceName: "Ledger Stax",
  compatDeviceWired: false,
} as unknown as DeviceConnectionResult;

function startConnector(
  request: Parameters<ReturnType<typeof createDeviceOnboardingConnector>["connect"]>[0] = {},
  input: { dmk?: DeviceManagementKit | null; knownDevices?: KnownDevice[] } = {},
) {
  const states = new Subject<UiState>();
  mockedConnectDevice.mockReturnValue(states as unknown as ReturnType<typeof connectDevice>);
  const events: DeviceOnboardingConnectionEvent[] = [];
  const connector = createDeviceOnboardingConnector({
    dmk: input.dmk === undefined ? dmk : input.dmk,
    knownDevices: input.knownDevices ?? [knownStax, otherKnownDevice],
    isMockServerEnabled: false,
  });
  const subscription = connector.connect(request).subscribe(event => events.push(event));
  const options = (): ConnectOptions => mockedConnectDevice.mock.calls[0]?.[0] as ConnectOptions;
  return { states, events, subscription, options };
}

describe("createDeviceOnboardingConnector", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("fails right away when there is no Device Management Kit", () => {
    const { events } = startConnector({}, { dmk: null });

    expect(events).toEqual([{ type: "failed", reason: "Device Management Kit is unavailable" }]);
    expect(mockedConnectDevice).not.toHaveBeenCalled();
  });

  it("connects to the paired device only when it is known", () => {
    const { options } = startConnector({ pairedDeviceId: otherKnownDevice.id });

    expect(options().knownDevices).toEqual([otherKnownDevice]);
  });

  it("connects to the updated device only while the device reboots after an OS update", () => {
    const { options } = startConnector({
      expectedDevice: {
        deviceId: knownStax.id,
        deviceName: "Ledger Stax 1A2B",
        modelId: knownStax.deviceModelId,
        wired: false,
      },
    });

    expect(options().knownDevices).toEqual([knownStax]);
  });

  it("connects to no known device when the updated device is not known", () => {
    const { options } = startConnector({ expectedDevice: null });

    expect(options().knownDevices).toEqual([]);
  });

  it("reports the connection once it is made", () => {
    const { events, options } = startConnector();

    options().onConnected(connectionResult);

    expect(events).toEqual([
      {
        type: "connected",
        connection: {
          dmk,
          sessionId: "session-1",
          reportedName: "Ledger Stax",
          device: {
            deviceId: "device-id",
            deviceName: "Ledger Stax",
            modelId: "stax",
            wired: false,
          },
        },
      },
    ]);
  });

  it("disconnects and fails when the connected device is not the paired one", async () => {
    const { events, options } = startConnector({ pairedDeviceId: "another-device-id" });

    options().onConnected(connectionResult);
    await Promise.resolve();
    await Promise.resolve();

    expect(disconnect).toHaveBeenCalledWith({ sessionId: "session-1" });
    expect(events).toEqual([{ type: "failed", reason: "Unable to reconnect to the device" }]);
  });

  it("picks an available device once, and again after a retry", () => {
    const onSelect = jest.fn();
    const retry = jest.fn();
    const { states, events } = startConnector();
    const discovering = {
      type: ConnectDeviceUIStateTypes.Discovering,
      devices: [{ type: "available", knownDevice: knownStax, onSelect }],
    } as unknown as UiState;

    states.next(discovering);
    states.next(discovering);
    expect(onSelect).toHaveBeenCalledTimes(1);

    states.next({
      type: ConnectDeviceUIStateTypes.ConnectionError,
      error: { type: "ble-pairing-refused" },
      retry,
    } as unknown as UiState);
    const failed = events[0];
    if (failed?.type === "failed") failed.retry?.();
    states.next(discovering);

    expect(retry).toHaveBeenCalledTimes(1);
    expect(onSelect).toHaveBeenCalledTimes(2);
  });

  it("does not pick a device that is not available", () => {
    const onSelect = jest.fn();
    const { states } = startConnector();

    states.next({
      type: ConnectDeviceUIStateTypes.Discovering,
      devices: [{ type: "not-available", knownDevice: knownStax, onSelect }],
    } as unknown as UiState);

    expect(onSelect).not.toHaveBeenCalled();
  });

  it("reports a discovery error with its retry", () => {
    const retry = jest.fn();
    const { states, events } = startConnector();

    states.next({
      type: ConnectDeviceUIStateTypes.DiscoveryError,
      error: { type: "ble-off" },
      retry,
    } as unknown as UiState);

    expect(events).toEqual([{ type: "failed", reason: "ble-off", retry: expect.any(Function) }]);
  });

  it("reports an error that cannot be retried without a retry", () => {
    const { states, events } = startConnector();

    states.next({
      type: ConnectDeviceUIStateTypes.DiscoveryError,
      error: { type: "ble-off" },
    } as unknown as UiState);

    expect(events).toEqual([{ type: "failed", reason: "ble-off", retry: undefined }]);
  });

  it.each([
    [ConnectDeviceUIStateTypes.NoKnownDevice, "no-known-device"],
    [ConnectDeviceUIStateTypes.UnknownError, "unknown-error"],
  ])("reports %s as %s", (type, reason) => {
    const { states, events } = startConnector();

    states.next({ type } as unknown as UiState);

    expect(events).toEqual([{ type: "failed", reason }]);
  });

  it("reports a broken connection stream", () => {
    const { states, events } = startConnector();

    states.error(new Error("stream broke"));

    expect(events).toEqual([{ type: "failed", reason: "Unable to connect to the device" }]);
  });

  it("stops connecting when the host unsubscribes", () => {
    const { states, subscription } = startConnector();

    subscription.unsubscribe();

    expect(states.observed).toBe(false);
  });
});

describe("toOnboardingConnection", () => {
  it("falls back to no display name when the device reports none", () => {
    const connection = toOnboardingConnection({
      ...connectionResult,
      connectedDevice: { modelId: DeviceModelId.NANO_X },
    } as unknown as DeviceConnectionResult);

    expect(connection.reportedName).toBeNull();
    expect(connection.device.modelId).toBe("nanoX");
  });
});
