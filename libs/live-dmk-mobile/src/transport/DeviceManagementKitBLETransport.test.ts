import { BlePlxManager } from "./BlePlxManager";
import { DeviceManagementKitBLETransport, tracer } from "./DeviceManagementKitBLETransport";
import { Observable, Subject, Subscription } from "rxjs";
import { DeviceModelId, getDeviceModel } from "@ledgerhq/devices";
import { State } from "react-native-ble-plx";
import { getDeviceManagementKit } from "../hooks";
import {
  ConnectedDevice,
  DeviceSessionState,
  DeviceStatus,
  DiscoveredDevice,
} from "@ledgerhq/device-management-kit";
import { activeDeviceSessionSubject } from "@ledgerhq/live-dmk-shared";
import { rnBleTransportIdentifier } from "@ledgerhq/device-transport-kit-react-native-ble";
import type { Subscription as TransportSubscription } from "@ledgerhq/hw-transport";

describe("DeviceManagementKitBLETransport", () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  describe("setLogLevel", () => {
    it("should trace not implemented", () => {
      // given
      const transport = DeviceManagementKitBLETransport;
      // when
      jest.spyOn(tracer, "trace");
      transport.setLogLevel("TEST");
      // then
      expect(tracer.trace).toHaveBeenCalledWith("setLogLevel not implemented", { level: "TEST" });
    });
  });

  describe("observeState", () => {
    afterEach(() => {
      jest.clearAllMocks();
    });

    it("should emit available", () => {
      // given
      const observer = new Subject<{ type: string; available: boolean }>();
      jest.spyOn(observer, "next");
      jest.spyOn(BlePlxManager.instance, "onStateChange").mockImplementation(callback => {
        callback(State.PoweredOn);
        return {
          remove: () => null,
        };
      });
      const transport = DeviceManagementKitBLETransport;
      // when
      transport.observeState(observer);
      // then
      expect(observer.next).toHaveBeenCalledWith({ type: "PoweredOn", available: true });
    });

    it("should not emit available", () => {
      // given
      const observer = new Subject<{ type: string; available: boolean }>();
      jest.spyOn(observer, "next");
      jest.spyOn(BlePlxManager.instance, "onStateChange").mockImplementation(callback => {
        callback(State.PoweredOff);
        return {
          remove: () => null,
        };
      });
      const transport = DeviceManagementKitBLETransport;
      // when
      transport.observeState(observer);
      // then
      expect(observer.next).toHaveBeenCalledWith({ type: "PoweredOff", available: false });
    });
    it("should call remove on unsubscribe", () => {
      // given
      const observer = new Subject<{ type: string; available: boolean }>();
      const rmBleObs = jest.fn();
      jest.spyOn(observer, "next");
      jest.spyOn(BlePlxManager.instance, "onStateChange").mockImplementation(callback => {
        callback(State.PoweredOff);
        return {
          remove: rmBleObs,
        };
      });
      const transport = DeviceManagementKitBLETransport;

      // when
      const sub = transport.observeState(observer);
      sub.unsubscribe();

      // then
      expect(rmBleObs).toHaveBeenCalled();
    });
  });

  describe("disconnectDevice", () => {
    afterEach(() => {
      jest.clearAllMocks();
    });
    it("should throw error if device is not connected", async () => {
      // given
      const transport = DeviceManagementKitBLETransport;
      const dmk = getDeviceManagementKit();
      // when
      jest.spyOn(dmk, "listConnectedDevices").mockReturnValue([]);
      // then
      try {
        await transport.disconnectDevice("deviceId");
      } catch (e) {
        expect(e).toEqual(new Error(`Device deviceId is not connected`));
      }
    });

    it("should disconnect a device", async () => {
      // given
      const transport = DeviceManagementKitBLETransport;
      const dmk = getDeviceManagementKit();
      jest.spyOn(dmk, "listConnectedDevices").mockReturnValue([
        {
          id: "deviceId",
          sessionId: "sessionId",
        } as ConnectedDevice,
      ]);
      jest.spyOn(dmk, "disconnect").mockResolvedValue(undefined);
      jest.spyOn(dmk, "getDeviceSessionState").mockReturnValue(
        new Observable(subscriber => {
          subscriber.next({ deviceStatus: DeviceStatus.NOT_CONNECTED } as DeviceSessionState);
        }),
      );
      try {
        // when
        const ret = await transport.disconnectDevice("deviceId");

        // then
        expect(dmk.disconnect).toHaveBeenCalledWith({ sessionId: "sessionId" });
        expect(dmk.getDeviceSessionState).toHaveBeenCalledWith({ sessionId: "sessionId" });
        expect(ret).toBeUndefined();
      } catch (e) {
        // should not happen
        console.error(e);
      }
    });

    it("should throw error if dmk disconnect throws", async () => {
      // given
      const transport = DeviceManagementKitBLETransport;
      const dmk = getDeviceManagementKit();
      jest.spyOn(dmk, "listConnectedDevices").mockReturnValue([
        {
          id: "deviceId",
          sessionId: "sessionId",
        } as ConnectedDevice,
      ]);
      jest.spyOn(dmk, "disconnect").mockRejectedValue(new Error("Disconnect error"));
      jest.spyOn(dmk, "getDeviceSessionState").mockReturnValue(
        new Observable(subscriber => {
          subscriber.next({ deviceStatus: DeviceStatus.NOT_CONNECTED } as DeviceSessionState);
        }),
      );
      try {
        // when
        await transport.disconnectDevice("deviceId");
      } catch (e) {
        // then
        expect(e).toEqual(new Error("Disconnect error"));
      }
    });
  });

  describe("open", () => {
    afterEach(() => {
      jest.clearAllMocks();
      jest.spyOn(activeDeviceSessionSubject, "getValue").mockReturnValue(null);
    });
    it("should return a new transport after dmk scanning and connect", async () => {
      // given
      const staticTransport = DeviceManagementKitBLETransport;
      const dmk = getDeviceManagementKit();
      jest.spyOn(dmk, "getDeviceSessionState").mockReturnValue(
        new Observable(subscriber => {
          subscriber.next({ deviceStatus: DeviceStatus.CONNECTED } as DeviceSessionState);
        }),
      );
      jest.spyOn(dmk, "listenToAvailableDevices").mockReturnValue(
        new Observable(subscriber => {
          subscriber.next([{ id: "deviceId" } as DiscoveredDevice]);
        }),
      );
      jest.spyOn(activeDeviceSessionSubject, "getValue").mockReturnValue(null);
      jest.spyOn(dmk, "connect").mockResolvedValue("sessionId");

      // when
      const transport = await staticTransport.open("deviceId");

      // then
      expect(transport.sessionId).toEqual("sessionId");
    });
    it("should connect to an already discovered device", async () => {
      // given
      const staticTransport = DeviceManagementKitBLETransport;
      const device = { id: "deviceId" } as DiscoveredDevice;
      const dmk = getDeviceManagementKit();
      jest.spyOn(dmk, "connect").mockResolvedValue("sessionId");
      // when
      const transport = await staticTransport.open(device);
      // then
      expect(transport.sessionId).toEqual("sessionId");
    });

    describe("with a connected device", () => {
      const connectedDevice = {
        id: "deviceId",
        name: "Ledger Flex ABCD",
        sessionId: "connectedSessionId",
        transport: rnBleTransportIdentifier,
        type: "BLE",
      } as ConnectedDevice;

      beforeEach(() => {
        jest
          .spyOn(getDeviceManagementKit(), "getDeviceSessionState")
          .mockReturnValue(new Observable());
        jest.spyOn(activeDeviceSessionSubject, "getValue").mockReturnValue(null);
        jest.spyOn(activeDeviceSessionSubject, "next");
      });

      afterEach(() => {
        jest.spyOn(getDeviceManagementKit(), "listConnectedDevices").mockReturnValue([]);
      });

      it("GIVEN the published session is the session of the connected device, WHEN opening its id, THEN it should return the published transport", async () => {
        // GIVEN
        const dmk = getDeviceManagementKit();
        jest.spyOn(dmk, "listConnectedDevices").mockReturnValue([connectedDevice]);
        const publishedTransport = new DeviceManagementKitBLETransport(dmk, "connectedSessionId");
        jest.spyOn(activeDeviceSessionSubject, "getValue").mockReturnValue({
          sessionId: "connectedSessionId",
          transport: publishedTransport,
        });

        // WHEN
        const transport = await DeviceManagementKitBLETransport.open("deviceId");

        // THEN
        expect(transport).toBe(publishedTransport);
        expect(activeDeviceSessionSubject.next).not.toHaveBeenCalled();
      });

      it("GIVEN a published session that is no longer connected, WHEN opening a device id, THEN it should scan and connect", async () => {
        // GIVEN
        const dmk = getDeviceManagementKit();
        jest.spyOn(dmk, "listConnectedDevices").mockReturnValue([]);
        jest.spyOn(activeDeviceSessionSubject, "getValue").mockReturnValue({
          sessionId: "staleSessionId",
          transport: new DeviceManagementKitBLETransport(dmk, "staleSessionId"),
        });
        jest
          .spyOn(dmk, "listenToAvailableDevices")
          .mockReturnValue(
            new Observable(subscriber => subscriber.next([{ id: "deviceId" } as DiscoveredDevice])),
          );
        jest.spyOn(dmk, "connect").mockResolvedValue("newSessionId");

        // WHEN
        const transport = await DeviceManagementKitBLETransport.open("deviceId");

        // THEN
        expect(transport.sessionId).toEqual("newSessionId");
        expect(activeDeviceSessionSubject.next).toHaveBeenCalledWith({
          sessionId: "newSessionId",
          transport,
        });
      });

      it("GIVEN a connected device with the same id, WHEN opening its id, THEN it should reuse its session without scanning", async () => {
        // GIVEN
        const dmk = getDeviceManagementKit();
        jest.spyOn(dmk, "listConnectedDevices").mockReturnValue([connectedDevice]);
        jest.spyOn(dmk, "listenToAvailableDevices");
        jest.spyOn(dmk, "connect");

        // WHEN
        const transport = await DeviceManagementKitBLETransport.open("deviceId");

        // THEN
        expect(transport.sessionId).toEqual("connectedSessionId");
        expect(activeDeviceSessionSubject.next).toHaveBeenCalledWith({
          sessionId: "connectedSessionId",
          transport,
        });
        expect(dmk.listenToAvailableDevices).not.toHaveBeenCalled();
        expect(dmk.connect).not.toHaveBeenCalled();
      });

      it("GIVEN a connected device with another id and the new default name, WHEN opening the old id and name, THEN it should scan instead of reusing its session", async () => {
        // GIVEN
        const dmk = getDeviceManagementKit();
        jest
          .spyOn(dmk, "listConnectedDevices")
          .mockReturnValue([{ ...connectedDevice, id: "newDeviceId", name: "ABCD" }]);
        jest
          .spyOn(dmk, "listenToAvailableDevices")
          .mockReturnValue(
            new Observable(subscriber =>
              subscriber.next([{ id: "newDeviceId", name: "ABCD" } as DiscoveredDevice]),
            ),
          );
        jest.spyOn(dmk, "connect").mockResolvedValue("newSessionId");

        // WHEN
        const transport = await DeviceManagementKitBLETransport.open(
          "deviceId",
          undefined,
          undefined,
          {
            matchDeviceByName: "Ledger Flex ABCD",
          },
        );

        // THEN
        expect(dmk.listenToAvailableDevices).toHaveBeenCalled();
        expect(transport.sessionId).toEqual("newSessionId");
      });

      it("GIVEN a connected device that does not match, WHEN opening another id, THEN it should scan and connect", async () => {
        // GIVEN
        const dmk = getDeviceManagementKit();
        jest
          .spyOn(dmk, "listConnectedDevices")
          .mockReturnValue([{ ...connectedDevice, id: "otherDeviceId", name: "Other" }]);
        jest
          .spyOn(dmk, "listenToAvailableDevices")
          .mockReturnValue(
            new Observable(subscriber => subscriber.next([{ id: "deviceId" } as DiscoveredDevice])),
          );
        jest.spyOn(dmk, "connect").mockResolvedValue("newSessionId");

        // WHEN
        const transport = await DeviceManagementKitBLETransport.open("deviceId");

        // THEN
        expect(transport.sessionId).toEqual("newSessionId");
        expect(dmk.connect).toHaveBeenCalledTimes(1);
      });
    });
  });

  describe("listen", () => {
    let subscription: TransportSubscription | undefined = undefined;
    afterEach(() => {
      jest.clearAllMocks();
      if (subscription) {
        subscription.unsubscribe();
        subscription = undefined;
      }
    });
    it("should listen to available devices", async () => {
      // given
      const staticTransport = DeviceManagementKitBLETransport;
      const observer = new Subject();
      const dmk = getDeviceManagementKit();
      jest.spyOn(dmk, "listenToAvailableDevices").mockReturnValue(
        new Observable(subscriber => {
          subscriber.next([
            {
              deviceModel: {
                model: "flex",
              },
            },
          ] as DiscoveredDevice[]);
        }),
      );
      jest.spyOn(observer, "next");

      // when
      subscription = staticTransport.listen(observer);

      // then
      expect(observer.next).toHaveBeenCalledWith({
        type: "add",
        descriptor: "",
        device: {
          deviceModel: {
            model: "flex",
          },
        },
        deviceModel: getDeviceModel(DeviceModelId.europa),
      });
    });
    it("should call stopDiscovering if unsubscribed", async () => {
      // given
      const staticTransport = DeviceManagementKitBLETransport;
      const dmk = getDeviceManagementKit();
      jest.spyOn(dmk, "stopDiscovering");
      jest.spyOn(dmk, "listenToAvailableDevices").mockReturnValue(
        new Observable(subscriber => {
          subscriber.next([]);
        }),
      );
      const observer = new Subject();
      // when
      subscription = staticTransport.listen(observer);
      subscription.unsubscribe();
      subscription = undefined;
      // then
      expect(dmk.stopDiscovering).toHaveBeenCalled();
    });
    it("should emit error if dmk listenToAvailableDevices throws", async () => {
      // given
      const staticTransport = DeviceManagementKitBLETransport;
      const observer = new Subject();
      const dmk = getDeviceManagementKit();
      jest.spyOn(dmk, "listenToAvailableDevices").mockReturnValue(
        new Observable(subscriber => {
          subscriber.error(new Error("error"));
        }),
      );
      jest.spyOn(observer, "error");

      // when
      subscription = staticTransport.listen(observer);

      // then
      expect(observer.error).toHaveBeenCalledWith(new Error("error"));
    });
  });

  // FixMe listenToDisconnect subscription should be cleared at some point
  describe("listenToDisconnect", () => {
    let subscription: Subscription | undefined = undefined;

    afterEach(() => {
      jest.clearAllMocks();
      if (subscription) {
        subscription.unsubscribe();
        subscription = undefined;
      }
    });
    it("should emit disconnect and reset active session if device session not connected", () => {
      // given
      const dmk = getDeviceManagementKit();
      jest.spyOn(dmk, "getDeviceSessionState").mockReturnValue(
        new Observable(subscriber =>
          subscriber.next({
            deviceStatus: DeviceStatus.NOT_CONNECTED,
          } as DeviceSessionState),
        ),
      );
      const transport = new DeviceManagementKitBLETransport(dmk, "session");
      jest.spyOn(activeDeviceSessionSubject, "next");
      jest.spyOn(transport, "emit");

      // when
      subscription = transport.listenToDisconnect();

      // then
      //expect(activeDeviceSessionSubject.next).toHaveBeenCalledWith(null);
      expect(transport.emit).toHaveBeenCalledWith("disconnect");
    });
    it("should not emit disconnect and reset active session if device session connected", () => {
      // given
      const dmk = getDeviceManagementKit();
      jest.spyOn(dmk, "getDeviceSessionState").mockReturnValue(
        new Observable(subscriber =>
          subscriber.next({
            deviceStatus: DeviceStatus.CONNECTED,
          } as DeviceSessionState),
        ),
      );
      const transport = new DeviceManagementKitBLETransport(dmk, "session");
      jest.spyOn(activeDeviceSessionSubject, "next");
      jest.spyOn(transport, "emit");

      // when
      subscription = transport.listenToDisconnect();

      // then
      expect(activeDeviceSessionSubject.next).toHaveBeenCalledTimes(0);
      expect(transport.emit).toHaveBeenCalledTimes(0);
    });
    it("should emit disconnect on dmk listen error", () => {
      // given
      const dmk = getDeviceManagementKit();
      jest.spyOn(dmk, "getDeviceSessionState").mockReturnValue(
        new Observable(subscriber => {
          subscriber.error(new Error("error"));
        }),
      );
      const transport = new DeviceManagementKitBLETransport(dmk, "session");
      jest.spyOn(transport, "emit");

      // when
      subscription = transport.listenToDisconnect();

      // then
      expect(transport.emit).toHaveBeenCalledWith("disconnect");
    });
    it("should emit disconnect on dmk listen complete", () => {
      // given
      const dmk = getDeviceManagementKit();
      jest.spyOn(dmk, "getDeviceSessionState").mockReturnValue(
        new Observable(subscriber => {
          subscriber.complete();
        }),
      );
      const transport = new DeviceManagementKitBLETransport(dmk, "session");
      jest.spyOn(transport, "emit");

      // when
      subscription = transport.listenToDisconnect();

      // then
      expect(transport.emit).toHaveBeenCalledWith("disconnect");
    });
  });

  describe.skip("close", () => {}); //Nothing on close

  describe("disconnect", () => {
    it("should call dmk disconnect", () => {
      // given
      const dmk = getDeviceManagementKit();
      jest.spyOn(dmk, "getDeviceSessionState").mockReturnValue(new Observable());
      const transport = new DeviceManagementKitBLETransport(getDeviceManagementKit(), "session");
      jest.spyOn(dmk, "disconnect").mockResolvedValue(undefined);
      // when
      transport.disconnect();
      // then
      expect(dmk.disconnect).toHaveBeenCalledWith({ sessionId: "session" });
    });
  });

  describe("exchange", () => {
    const aBleDevice = (overrides: Partial<ConnectedDevice>) =>
      ({ transport: rnBleTransportIdentifier, type: "BLE", ...overrides }) as ConnectedDevice;
    const nanoX = aBleDevice({ id: "nanoXId", name: "Ledger Nano X 1A2B", sessionId: "nanoX" });
    const flex = aBleDevice({ id: "flexId", name: "Ledger Flex ABCD", sessionId: "flex" });
    const response = {
      data: Uint8Array.from([0x42]),
      statusCode: Uint8Array.from([0x90, 0x00]),
    };

    beforeEach(() => {
      jest.clearAllMocks();
      const dmk = getDeviceManagementKit();
      jest.spyOn(dmk, "getDeviceSessionState").mockReturnValue(new Observable());
      jest.spyOn(dmk, "sendApdu").mockResolvedValue(response);
    });

    afterEach(() => {
      jest.spyOn(getDeviceManagementKit(), "listConnectedDevices").mockReturnValue([]);
      jest.spyOn(activeDeviceSessionSubject, "getValue").mockReturnValue(null);
    });

    it("should throw an error if its session is gone and none is published", async () => {
      // given
      const dmk = getDeviceManagementKit();
      jest.spyOn(dmk, "listConnectedDevices").mockReturnValue([]);
      jest.spyOn(activeDeviceSessionSubject, "getValue").mockReturnValue(null);
      const transport = new DeviceManagementKitBLETransport(dmk, "session");

      // when
      const result = transport.exchange(Buffer.from([]));

      // then
      await expect(result).rejects.toEqual(new Error("No active session found"));
      expect(dmk.sendApdu).not.toHaveBeenCalled();
    });

    it("should call dmk sendApdu on its own session and return the response", async () => {
      // given
      const dmk = getDeviceManagementKit();
      jest.spyOn(dmk, "listConnectedDevices").mockReturnValue([nanoX]);
      const transport = new DeviceManagementKitBLETransport(dmk, "nanoX");
      jest.spyOn(dmk, "sendApdu").mockResolvedValue({
        data: Uint8Array.from([0x42, 0x21, 0x34, 0x44, 0x54, 0x67, 0x89]),
        statusCode: Uint8Array.from([0x90, 0x00]),
      });
      const abortTimeoutMs = 42;

      // when
      const result = await transport.exchange(Buffer.from([0x43, 0x89, 0x04, 0x30, 0x44]), {
        abortTimeoutMs,
      });

      // then
      expect(dmk.sendApdu).toHaveBeenCalledWith({
        sessionId: "nanoX",
        apdu: Uint8Array.from([0x43, 0x89, 0x04, 0x30, 0x44]),
        abortTimeout: abortTimeoutMs,
      });
      expect(result).toEqual(Buffer.from([0x42, 0x21, 0x34, 0x44, 0x54, 0x67, 0x89, 0x90, 0x00]));
    });

    it("GIVEN two transports on two sessions, WHEN each sends an APDU, THEN each lands on its own session", async () => {
      // GIVEN
      const dmk = getDeviceManagementKit();
      jest.spyOn(dmk, "listConnectedDevices").mockReturnValue([nanoX, flex]);
      const nanoXTransport = new DeviceManagementKitBLETransport(dmk, "nanoX");
      const flexTransport = new DeviceManagementKitBLETransport(dmk, "flex");
      jest
        .spyOn(activeDeviceSessionSubject, "getValue")
        .mockReturnValue({ sessionId: "flex", transport: flexTransport });

      // WHEN
      await nanoXTransport.exchange(Buffer.from([0x01]));
      await flexTransport.exchange(Buffer.from([0x02]));

      // THEN
      expect(dmk.sendApdu).toHaveBeenNthCalledWith(
        1,
        expect.objectContaining({ sessionId: "nanoX" }),
      );
      expect(dmk.sendApdu).toHaveBeenNthCalledWith(
        2,
        expect.objectContaining({ sessionId: "flex" }),
      );
    });

    it("GIVEN its session dropped and the same device id came back, WHEN it sends an APDU, THEN it adopts the published session", async () => {
      // GIVEN
      const dmk = getDeviceManagementKit();
      const listConnectedDevices = jest.spyOn(dmk, "listConnectedDevices").mockReturnValue([nanoX]);
      const transport = new DeviceManagementKitBLETransport(dmk, "nanoX");
      await transport.exchange(Buffer.from([0x01]));
      const reconnectedNanoX = { ...nanoX, sessionId: "reconnected" };
      listConnectedDevices.mockReturnValue([reconnectedNanoX]);
      jest.spyOn(activeDeviceSessionSubject, "getValue").mockReturnValue({
        sessionId: "reconnected",
        transport: new DeviceManagementKitBLETransport(dmk, "reconnected"),
      });

      // WHEN
      await transport.exchange(Buffer.from([0x02]));

      // THEN
      expect(dmk.sendApdu).toHaveBeenLastCalledWith(
        expect.objectContaining({ sessionId: "reconnected" }),
      );
      expect(transport.sessionId).toBe("reconnected");
    });

    it("GIVEN its session dropped and a device with a matching name but another id is published, WHEN it sends an APDU, THEN it throws", async () => {
      // GIVEN
      const dmk = getDeviceManagementKit();
      const listConnectedDevices = jest.spyOn(dmk, "listConnectedDevices").mockReturnValue([nanoX]);
      const transport = new DeviceManagementKitBLETransport(dmk, "nanoX");
      await transport.exchange(Buffer.from([0x01]));
      const sameName = aBleDevice({ id: "otherId", name: "1A2B", sessionId: "other" });
      listConnectedDevices.mockReturnValue([sameName]);
      jest.spyOn(activeDeviceSessionSubject, "getValue").mockReturnValue({
        sessionId: "other",
        transport: new DeviceManagementKitBLETransport(dmk, "other"),
      });

      // WHEN
      const result = transport.exchange(Buffer.from([0x02]));

      // THEN
      await expect(result).rejects.toEqual(new Error("No active session found"));
      expect(dmk.sendApdu).toHaveBeenCalledTimes(1);
    });

    it("GIVEN its session dropped and another device is published, WHEN it sends an APDU, THEN it throws", async () => {
      // GIVEN
      const dmk = getDeviceManagementKit();
      const listConnectedDevices = jest
        .spyOn(dmk, "listConnectedDevices")
        .mockReturnValue([nanoX, flex]);
      const transport = new DeviceManagementKitBLETransport(dmk, "nanoX");
      await transport.exchange(Buffer.from([0x01]));
      listConnectedDevices.mockReturnValue([flex]);
      jest.spyOn(activeDeviceSessionSubject, "getValue").mockReturnValue({
        sessionId: "flex",
        transport: new DeviceManagementKitBLETransport(dmk, "flex"),
      });

      // WHEN
      const result = transport.exchange(Buffer.from([0x02]));

      // THEN
      await expect(result).rejects.toEqual(new Error("No active session found"));
      expect(dmk.sendApdu).toHaveBeenCalledTimes(1);
    });

    it("should return an error if dmk sendApdu throws", async () => {
      // given
      const dmk = getDeviceManagementKit();
      jest.spyOn(dmk, "listConnectedDevices").mockReturnValue([nanoX]);
      const transport = new DeviceManagementKitBLETransport(dmk, "nanoX");
      jest.spyOn(dmk, "sendApdu").mockRejectedValue(new Error("SendApdu error"));

      // when
      const result = transport.exchange(Buffer.from([0x43, 0x89, 0x04, 0x30, 0x44]));

      // then
      await expect(result).rejects.toEqual(new Error("SendApdu error"));
    });
  });
});
