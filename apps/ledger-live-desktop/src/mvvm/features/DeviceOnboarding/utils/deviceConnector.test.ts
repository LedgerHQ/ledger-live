import { DeviceModelId } from "@ledgerhq/devices";
import { ConnectDeviceUIStateTypes } from "@ledgerhq/live-dmk-desktop";
import type { Device } from "@ledgerhq/live-common/hw/actions/types";
import type { DeviceConnectionResult } from "@ledgerhq/live-dmk-shared";
import { firstValueFrom } from "rxjs";
import { createDeviceOnboardingConnector } from "./deviceConnector";
import { releaseUnopenedConnection } from "./ports";

const openTransport = jest.fn();
const disconnectTransport = jest.fn().mockResolvedValue(undefined);
const getConnectedDevice = jest.fn();
const listConnectedDevices = jest.fn();
const connectDevice = jest.fn();

jest.mock("@ledgerhq/live-dmk-desktop", () => ({
  ConnectDeviceUIStateTypes: {
    Discovering: "discovering",
    DiscoveryError: "discovery-error",
    ConnectionError: "connection-error",
    NoKnownDevice: "no-known-device",
    UnknownError: "unknown-error",
  },
  DeviceManagementKitTransport: {
    open: () => openTransport(),
  },
  connectDevice: (input: unknown) => connectDevice(input),
  getDeviceManagementKit: () => ({
    getConnectedDevice: (input: { sessionId: string }) => getConnectedDevice(input),
    listConnectedDevices: () => listConnectedDevices(),
    disconnect: (input: { sessionId: string }) => disconnectTransport(input),
  }),
  mockserverIdentifier: "mockserver",
  webHidTransportIdentifier: "web-hid",
}));

const nanoX: Device = {
  deviceId: "nano-x-id",
  deviceName: "Nano X 1A2B",
  modelId: DeviceModelId.nanoX,
  wired: true,
};

const connectedNanoX = {
  id: "nano-x-id",
  name: "Nano X 1A2B",
  modelId: "nanoX",
  transport: "web-hid",
};

const transportHandle = { sessionId: "session-1", dmk: { disconnect: disconnectTransport } };

function flushPromises() {
  return new Promise(resolve => setTimeout(resolve, 0));
}

beforeEach(() => {
  jest.clearAllMocks();
  openTransport.mockResolvedValue(transportHandle);
  listConnectedDevices.mockReturnValue([]);
  getConnectedDevice.mockReturnValue(connectedNanoX);
});

describe("createDeviceOnboardingConnector", () => {
  describe("first connection", () => {
    it("should report the discovered device as connected when no device is expected", async () => {
      const connector = createDeviceOnboardingConnector({ isMockServerEnabled: false });

      const event = await firstValueFrom(
        connector.connect({ pairedDeviceId: undefined, expectedDevice: undefined }),
      );

      expect(event).toEqual({
        type: "connected",
        connection: expect.objectContaining({
          sessionId: "session-1",
          device: expect.objectContaining({ deviceId: "nano-x-id", wired: true }),
        }),
      });
      expect(connectDevice).not.toHaveBeenCalled();
    });

    it("should report a failure when no device shows up", async () => {
      openTransport.mockRejectedValueOnce(new Error("timeout"));
      const connector = createDeviceOnboardingConnector({ isMockServerEnabled: false });

      const event = await firstValueFrom(connector.connect({ expectedDevice: undefined }));

      expect(event).toEqual({ type: "failed", reason: "no-device-found" });
    });

    it("should release a session that completes after the connection was abandoned", async () => {
      let completeDiscovery: (transport: typeof transportHandle) => void = () => undefined;
      openTransport.mockReturnValueOnce(
        new Promise(resolve => {
          completeDiscovery = resolve;
        }),
      );
      const connector = createDeviceOnboardingConnector({ isMockServerEnabled: false });
      const observer = jest.fn();

      const subscription = connector.connect({ expectedDevice: undefined }).subscribe(observer);
      subscription.unsubscribe();
      completeDiscovery(transportHandle);
      await flushPromises();

      expect(disconnectTransport).toHaveBeenCalledTimes(1);
      expect(observer).not.toHaveBeenCalled();
    });

    it("should leave a session that was already connected before the discovery", async () => {
      const reusedSession = {
        sessionId: "session-reused",
        dmk: { disconnect: disconnectTransport },
      };
      listConnectedDevices.mockReturnValue([{ sessionId: "session-reused" }]);
      let completeDiscovery: () => void = () => undefined;
      openTransport.mockReturnValueOnce(
        new Promise(resolve => {
          completeDiscovery = () => resolve(reusedSession);
        }),
      );
      const connector = createDeviceOnboardingConnector({ isMockServerEnabled: false });

      const subscription = connector.connect({ expectedDevice: undefined }).subscribe();
      subscription.unsubscribe();
      completeDiscovery();
      await flushPromises();

      expect(disconnectTransport).not.toHaveBeenCalled();
    });

    it("should release a host-created first connection when rejected before opening", async () => {
      disconnectTransport.mockResolvedValue(undefined);
      const connector = createDeviceOnboardingConnector({ isMockServerEnabled: false });

      const event = await firstValueFrom(connector.connect({ expectedDevice: undefined }));
      expect(event.type).toBe("connected");
      if (event.type !== "connected") return;

      await releaseUnopenedConnection(event.connection);

      expect(disconnectTransport).toHaveBeenCalledWith({ sessionId: "session-1" });
    });

    it("should leave a reused first connection connected when rejected before opening", async () => {
      disconnectTransport.mockResolvedValue(undefined);
      listConnectedDevices.mockReturnValue([{ sessionId: "session-1" }]);
      const connector = createDeviceOnboardingConnector({ isMockServerEnabled: false });

      const event = await firstValueFrom(connector.connect({ expectedDevice: undefined }));
      expect(event.type).toBe("connected");
      if (event.type !== "connected") return;

      await releaseUnopenedConnection(event.connection);

      expect(disconnectTransport).not.toHaveBeenCalled();
    });
  });

  describe("adopted session", () => {
    const result = {
      dmk: { disconnect: disconnectTransport },
      sessionId: "session-adopted",
      connectedDevice: connectedNanoX,
      compatDeviceId: "nano-x-id",
      compatDeviceName: "Nano X 1A2B",
      compatDeviceWired: true,
    } as unknown as DeviceConnectionResult;

    it("should give the run a connection to the device that another screen connected", () => {
      const connector = createDeviceOnboardingConnector({ isMockServerEnabled: false });

      expect(connector.adopt(result, { isNewSession: true })).toEqual({
        dmk: result.dmk,
        sessionId: "session-adopted",
        reportedName: "Nano X 1A2B",
        device: nanoX,
      });
      expect(openTransport).not.toHaveBeenCalled();
    });

    it("should reconnect the adopted device by its paired id", () => {
      connectDevice.mockReturnValue({ subscribe: () => ({ unsubscribe: () => undefined }) });
      const connector = createDeviceOnboardingConnector({ isMockServerEnabled: false });
      connector.adopt(result, { isNewSession: true });

      connector.connect({ pairedDeviceId: "nano-x-id" }).subscribe().unsubscribe();

      expect(connectDevice).toHaveBeenCalledWith(
        expect.objectContaining({
          knownDevices: [expect.objectContaining({ id: "nano-x-id", transport: "web-hid" })],
        }),
      );
    });
  });

  describe("reconnection", () => {
    it("should connect to the expected device with no selection when it is the only known device", async () => {
      connectDevice.mockImplementation(({ onConnected }) => {
        onConnected({
          dmk: {},
          sessionId: "session-2",
          connectedDevice: connectedNanoX,
          compatDeviceId: "nano-x-id",
          compatDeviceName: "Nano X 1A2B",
          compatDeviceWired: true,
        });
        return { subscribe: () => ({ unsubscribe: () => undefined }) };
      });
      const connector = createDeviceOnboardingConnector({ isMockServerEnabled: false });

      const event = await firstValueFrom(connector.connect({ expectedDevice: nanoX }));

      expect(connectDevice).toHaveBeenCalledWith(
        expect.objectContaining({
          knownDevices: [
            expect.objectContaining({
              id: "nano-x-id",
              deviceModelId: DeviceModelId.nanoX,
              transport: "web-hid",
            }),
          ],
        }),
      );
      expect(event).toEqual(
        expect.objectContaining({
          type: "connected",
          connection: expect.objectContaining({ sessionId: "session-2" }),
        }),
      );
    });

    it("should reconnect through the transport the device first connected with", async () => {
      getConnectedDevice.mockReturnValue({ ...connectedNanoX, transport: "mockserver" });
      connectDevice.mockReturnValue({ subscribe: () => ({ unsubscribe: () => undefined }) });
      const connector = createDeviceOnboardingConnector({ isMockServerEnabled: true });

      await firstValueFrom(connector.connect({ expectedDevice: undefined }));
      connector.connect({ expectedDevice: nanoX }).subscribe().unsubscribe();

      expect(connectDevice).toHaveBeenCalledWith(
        expect.objectContaining({
          knownDevices: [expect.objectContaining({ id: "nano-x-id", transport: "mockserver" })],
        }),
      );
    });

    it("should fall back to the mock server transport when it is enabled and the device is unknown", () => {
      connectDevice.mockReturnValue({ subscribe: () => ({ unsubscribe: () => undefined }) });
      const connector = createDeviceOnboardingConnector({ isMockServerEnabled: true });

      connector.connect({ expectedDevice: nanoX }).subscribe().unsubscribe();

      expect(connectDevice).toHaveBeenCalledWith(
        expect.objectContaining({
          knownDevices: [expect.objectContaining({ transport: "mockserver" })],
          isMockServerEnabled: true,
        }),
      );
    });

    it("should pass the mock server setting to the device connection", () => {
      const subscription = { unsubscribe: () => undefined };
      connectDevice.mockReturnValue({ subscribe: () => subscription });
      const connector = createDeviceOnboardingConnector({ isMockServerEnabled: true });

      connector.connect({ expectedDevice: nanoX }).subscribe().unsubscribe();

      expect(connectDevice).toHaveBeenCalledWith(
        expect.objectContaining({ isMockServerEnabled: true }),
      );
    });

    it("should report a failure when the connection state reports no known device", async () => {
      connectDevice.mockReturnValue({
        subscribe: (observer: { next: (state: unknown) => void }) => {
          observer.next({ type: ConnectDeviceUIStateTypes.NoKnownDevice });
          return { unsubscribe: () => undefined };
        },
      });
      const connector = createDeviceOnboardingConnector({ isMockServerEnabled: false });

      const event = await firstValueFrom(connector.connect({ expectedDevice: nanoX }));

      expect(event).toEqual({ type: "failed", reason: "no-known-device" });
    });

    it("should reconnect a paired device by its id as the Ledger it connected as", async () => {
      connectDevice.mockReturnValue({ subscribe: () => ({ unsubscribe: () => undefined }) });
      const connector = createDeviceOnboardingConnector({ isMockServerEnabled: false });
      await firstValueFrom(connector.connect({ pairedDeviceId: undefined }));

      connector.connect({ pairedDeviceId: "nano-x-id" }).subscribe().unsubscribe();

      expect(connectDevice).toHaveBeenCalledWith(
        expect.objectContaining({
          knownDevices: [
            expect.objectContaining({ id: "nano-x-id", deviceModelId: DeviceModelId.nanoX }),
          ],
        }),
      );
      expect(openTransport).toHaveBeenCalledTimes(1);
    });

    it("should accept a WebHID reconnection with a new id for the same model and preserve the paired id", async () => {
      const repluggedNanoX = { ...connectedNanoX, id: "new-webhid-uuid", name: "Nano X 9Z9Z" };
      const connector = createDeviceOnboardingConnector({ isMockServerEnabled: false });
      await firstValueFrom(connector.connect({ pairedDeviceId: undefined }));
      connectDevice.mockImplementation(({ onConnected }) => {
        onConnected({
          dmk: { disconnect: disconnectTransport },
          sessionId: "session-2",
          connectedDevice: repluggedNanoX,
          compatDeviceId: "new-webhid-uuid",
          compatDeviceName: "Nano X 9Z9Z",
          compatDeviceWired: true,
        });
        return { subscribe: () => ({ unsubscribe: () => undefined }) };
      });

      const event = await firstValueFrom(connector.connect({ pairedDeviceId: "nano-x-id" }));

      expect(event).toEqual(
        expect.objectContaining({
          type: "connected",
          connection: expect.objectContaining({
            sessionId: "session-2",
            device: expect.objectContaining({ deviceId: "nano-x-id" }),
          }),
        }),
      );
      expect(disconnectTransport).not.toHaveBeenCalled();
    });

    it("should reject a different model on WebHID when reconnecting a paired device", async () => {
      const staxOnWebHid = {
        ...connectedNanoX,
        id: "stax-webhid-uuid",
        modelId: DeviceModelId.stax,
        name: "Ledger Stax",
      };
      const connector = createDeviceOnboardingConnector({ isMockServerEnabled: false });
      await firstValueFrom(connector.connect({ pairedDeviceId: undefined }));
      connectDevice.mockImplementation(({ onConnected }) => {
        onConnected({
          dmk: { disconnect: disconnectTransport },
          sessionId: "session-2",
          connectedDevice: staxOnWebHid,
          compatDeviceId: "stax-webhid-uuid",
          compatDeviceName: "Ledger Stax",
          compatDeviceWired: true,
        });
        return { subscribe: () => ({ unsubscribe: () => undefined }) };
      });

      const event = await firstValueFrom(connector.connect({ pairedDeviceId: "nano-x-id" }));

      expect(event).toEqual({ type: "failed", reason: "wrong-device" });
      expect(disconnectTransport).toHaveBeenCalledWith({ sessionId: "session-2" });
    });

    it("should not accept another Ledger of the same model for a paired device on a non-WebHID transport", async () => {
      const mockNanoX = { ...connectedNanoX, transport: "mockserver" };
      const otherNanoX = { ...mockNanoX, id: "other-nano-x-id", name: "Nano X 9Z9Z" };
      getConnectedDevice.mockReturnValue(mockNanoX);
      const connector = createDeviceOnboardingConnector({ isMockServerEnabled: true });
      await firstValueFrom(connector.connect({ pairedDeviceId: undefined }));
      connectDevice.mockImplementation(({ onConnected }) => {
        onConnected({
          dmk: { disconnect: disconnectTransport },
          sessionId: "session-2",
          connectedDevice: otherNanoX,
          compatDeviceId: "other-nano-x-id",
          compatDeviceName: "Nano X 9Z9Z",
          compatDeviceWired: true,
        });
        return { subscribe: () => ({ unsubscribe: () => undefined }) };
      });

      const event = await firstValueFrom(connector.connect({ pairedDeviceId: "nano-x-id" }));

      expect(event).toEqual({ type: "failed", reason: "wrong-device" });
      expect(disconnectTransport).toHaveBeenCalledWith({ sessionId: "session-2" });
    });

    it("should reject a WebHID device of the same model when reconnecting a non-WebHID paired device", async () => {
      const mockNanoX = { ...connectedNanoX, transport: "mockserver" };
      const webHidNanoX = { ...connectedNanoX, id: "other-webhid-id", transport: "web-hid" };
      getConnectedDevice.mockReturnValue(mockNanoX);
      const connector = createDeviceOnboardingConnector({ isMockServerEnabled: true });
      await firstValueFrom(connector.connect({ pairedDeviceId: undefined }));
      connectDevice.mockImplementation(({ onConnected }) => {
        onConnected({
          dmk: { disconnect: disconnectTransport },
          sessionId: "session-2",
          connectedDevice: webHidNanoX,
          compatDeviceId: "other-webhid-id",
          compatDeviceName: "Nano X 1A2B",
          compatDeviceWired: true,
        });
        return { subscribe: () => ({ unsubscribe: () => undefined }) };
      });

      const event = await firstValueFrom(connector.connect({ pairedDeviceId: "nano-x-id" }));

      expect(event).toEqual({ type: "failed", reason: "wrong-device" });
      expect(disconnectTransport).toHaveBeenCalledWith({ sessionId: "session-2" });
    });

    it("should accept the rebooted Ledger that comes back with a new id after an update", async () => {
      const rebootedNanoX = { ...connectedNanoX, id: "rebooted-nano-x-id" };
      connectDevice.mockImplementation(({ onConnected }) => {
        onConnected({
          dmk: { disconnect: disconnectTransport },
          sessionId: "session-3",
          connectedDevice: rebootedNanoX,
          compatDeviceId: "rebooted-nano-x-id",
          compatDeviceName: "Nano X 1A2B",
          compatDeviceWired: true,
        });
        return { subscribe: () => ({ unsubscribe: () => undefined }) };
      });
      const connector = createDeviceOnboardingConnector({ isMockServerEnabled: false });

      const event = await firstValueFrom(connector.connect({ expectedDevice: nanoX }));

      expect(event).toEqual(
        expect.objectContaining({
          type: "connected",
          connection: expect.objectContaining({ sessionId: "session-3" }),
        }),
      );
      expect(disconnectTransport).not.toHaveBeenCalled();
    });

    it("should not accept any other device for a paired id it does not know", async () => {
      const connector = createDeviceOnboardingConnector({ isMockServerEnabled: false });

      const event = await firstValueFrom(connector.connect({ pairedDeviceId: "other-id" }));

      expect(event).toEqual({ type: "failed", reason: "no-known-device" });
      expect(openTransport).not.toHaveBeenCalled();
      expect(connectDevice).not.toHaveBeenCalled();
    });

    describe("connection states", () => {
      function emitStates(...states: unknown[]) {
        connectDevice.mockReturnValue({
          subscribe: (observer: { next: (state: unknown) => void; error: () => void }) => {
            states.forEach(state => {
              if (state instanceof Error) observer.error();
              else observer.next(state);
            });
            return { unsubscribe: () => undefined };
          },
        });
      }

      function collectEvents(): { events: unknown[]; subscribe: () => void } {
        const events: unknown[] = [];
        const connector = createDeviceOnboardingConnector({ isMockServerEnabled: false });
        return {
          events,
          subscribe: () => {
            connector.connect({ expectedDevice: nanoX }).subscribe(event => events.push(event));
          },
        };
      }

      it("should select an available device only once while discovery keeps reporting it", () => {
        const onSelect = jest.fn();
        const available = { type: "available", knownDevice: { id: "nano-x-id" }, onSelect };
        const discovering = { type: ConnectDeviceUIStateTypes.Discovering, devices: [available] };
        emitStates(discovering, discovering);
        const { subscribe } = collectEvents();

        subscribe();

        expect(onSelect).toHaveBeenCalledTimes(1);
      });

      it("should not select anything while no device is available", () => {
        const onSelect = jest.fn();
        const busy = { type: "busy", knownDevice: { id: "nano-x-id" }, onSelect };
        emitStates({ type: ConnectDeviceUIStateTypes.Discovering, devices: [busy] });
        const { subscribe } = collectEvents();

        subscribe();

        expect(onSelect).not.toHaveBeenCalled();
      });

      it("should report a discovery error with its reason and retry action", () => {
        const retry = jest.fn();
        emitStates({
          type: ConnectDeviceUIStateTypes.DiscoveryError,
          error: { type: "timeout" },
          retry,
        });
        const { events, subscribe } = collectEvents();

        subscribe();

        expect(events).toEqual([{ type: "failed", reason: "timeout", retry }]);
      });

      it("should report a connection error with its reason and retry action", () => {
        const retry = jest.fn();
        emitStates({
          type: ConnectDeviceUIStateTypes.ConnectionError,
          error: { type: "locked" },
          retry,
        });
        const { events, subscribe } = collectEvents();

        subscribe();

        expect(events).toEqual([{ type: "failed", reason: "locked", retry }]);
      });

      it("should report an unknown error", () => {
        emitStates({ type: ConnectDeviceUIStateTypes.UnknownError });
        const { events, subscribe } = collectEvents();

        subscribe();

        expect(events).toEqual([{ type: "failed", reason: "unknown-error" }]);
      });

      it("should report a failure when the connection stream errors", () => {
        emitStates(new Error("stream closed"));
        const { events, subscribe } = collectEvents();

        subscribe();

        expect(events).toEqual([{ type: "failed", reason: "Unable to connect to the device" }]);
      });
    });
  });
});
