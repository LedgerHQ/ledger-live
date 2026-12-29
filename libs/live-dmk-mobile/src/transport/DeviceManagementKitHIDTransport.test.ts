import { BehaviorSubject, Observable, Subject } from "rxjs";
import {
  ConnectedDevice,
  DeviceManagementKit,
  DeviceModelId as DMKDeviceModelId,
  DeviceSessionState,
  DeviceSessionStateType,
  DeviceStatus,
  DiscoveredDevice,
  SendApduEmptyResponseError,
  DeviceDisconnectedBeforeSendingApdu,
  DeviceDisconnectedWhileSendingError,
} from "@ledgerhq/device-management-kit";
import {
  DeviceManagementKitHIDTransport,
  activeDeviceSessionSubject,
} from "./DeviceManagementKitHIDTransport";
import { rnHidTransportIdentifier } from "@ledgerhq/device-transport-kit-react-native-hid";
import { DisconnectedDevice } from "@ledgerhq/hw-transport/errors";

function createMockDMK(): DeviceManagementKit {
  const mock = {
    getDeviceSessionState: jest.fn(),
    getConnectedDevice: jest.fn(),
    connect: jest.fn(),
    disconnect: jest.fn(),
    listenToAvailableDevices: jest.fn(),
    listConnectedDevices: jest.fn(() => []),
    listenToConnectedDevice: jest.fn(),
    sendApdu: jest.fn(),
    disableDeviceSessionRefresher: jest.fn(() => jest.fn()),
  };
  return mock as unknown as DeviceManagementKit;
}

const aMockedDeviceSessionState: DeviceSessionState = {
  deviceStatus: DeviceStatus.CONNECTED,
  sessionStateType: DeviceSessionStateType.Connected,
  deviceModelId: DMKDeviceModelId.FLEX,
};

const createMockDiscoveredDevice = (
  overrides: Partial<DiscoveredDevice> = {},
): DiscoveredDevice => {
  return {
    id: "deviceId",
    name: "FLEX",
    deviceModel: {
      model: DMKDeviceModelId.FLEX,
      name: "FLEX",
      id: DMKDeviceModelId.FLEX,
    },
    transport: "RN_HID",
    ...overrides,
  };
};

describe("DeviceManagementKitHIDTransport", () => {
  beforeEach(() => {
    jest.restoreAllMocks();
  });

  describe("open", () => {
    it("given there is no active session, it should wait for a new device to be available and return a new transport", async () => {
      // given
      const mockDMK = createMockDMK();
      jest.mocked(mockDMK.getDeviceSessionState).mockReturnValue(
        new BehaviorSubject({
          ...aMockedDeviceSessionState,
          deviceStatus: DeviceStatus.NOT_CONNECTED,
        }).asObservable(),
      );
      jest.spyOn(activeDeviceSessionSubject, "getValue").mockReturnValue(null);

      const mockedDiscoveredDevice = createMockDiscoveredDevice();
      const mockedListenToAvailableDevices = jest.mocked(mockDMK.listenToAvailableDevices);
      mockedListenToAvailableDevices.mockReturnValue(
        new Observable(subscriber => {
          subscriber.next([mockedDiscoveredDevice]);
        }),
      );
      const mockedConnect = jest.mocked(mockDMK.connect);
      mockedConnect.mockResolvedValue("sessionId");

      // when
      const transport = await DeviceManagementKitHIDTransport.open(
        "",
        undefined,
        undefined,
        mockDMK,
      );

      // then
      expect(transport).toBeInstanceOf(DeviceManagementKitHIDTransport);
      expect(transport.sessionId).toEqual("sessionId");
      expect(mockedListenToAvailableDevices).toHaveBeenCalledWith({
        transport: rnHidTransportIdentifier,
      });
      expect(mockedConnect).toHaveBeenCalledWith({
        device: mockedDiscoveredDevice,
        sessionRefresherOptions: { isRefresherDisabled: true },
      });
    });

    describe("with a connected device", () => {
      const connectedDevice: ConnectedDevice = {
        id: "deviceId",
        type: "USB",
        transport: rnHidTransportIdentifier,
        sessionId: "connectedSessionId",
        modelId: DMKDeviceModelId.FLEX,
        name: "FLEX",
      };

      const createMockDMKWithConnectedDevice = () => {
        const mockDMK = createMockDMK();
        jest.mocked(mockDMK.listConnectedDevices).mockReturnValue([connectedDevice]);
        jest
          .mocked(mockDMK.getDeviceSessionState)
          .mockReturnValue(new BehaviorSubject(aMockedDeviceSessionState).asObservable());
        return mockDMK;
      };

      beforeEach(() => {
        jest.spyOn(activeDeviceSessionSubject, "getValue").mockReturnValue(null);
        jest.spyOn(activeDeviceSessionSubject, "next");
      });

      it("GIVEN the published session is the session of the connected USB device, WHEN opening its id, THEN it should return the published transport", async () => {
        // GIVEN
        const mockDMK = createMockDMKWithConnectedDevice();
        const publishedTransport = new DeviceManagementKitHIDTransport(
          mockDMK,
          "connectedSessionId",
        );
        jest
          .spyOn(activeDeviceSessionSubject, "getValue")
          .mockReturnValue({ transport: publishedTransport });

        // WHEN
        const transport = await DeviceManagementKitHIDTransport.open(
          "usb|deviceId",
          undefined,
          undefined,
          mockDMK,
        );

        // THEN
        expect(transport).toBe(publishedTransport);
        expect(activeDeviceSessionSubject.next).not.toHaveBeenCalled();
      });

      it("GIVEN a published session that is no longer connected, WHEN opening an id, THEN it should connect to the first available device", async () => {
        // GIVEN
        const mockDMK = createMockDMK();
        jest.mocked(mockDMK.getDeviceSessionState).mockReturnValue(new Observable());
        jest.spyOn(activeDeviceSessionSubject, "getValue").mockReturnValue({
          transport: new DeviceManagementKitHIDTransport(mockDMK, "staleSessionId"),
        });
        const discoveredDevice = createMockDiscoveredDevice();
        jest
          .mocked(mockDMK.listenToAvailableDevices)
          .mockReturnValue(new Observable(subscriber => subscriber.next([discoveredDevice])));
        jest.mocked(mockDMK.connect).mockResolvedValue("newSessionId");

        // WHEN
        const transport = await DeviceManagementKitHIDTransport.open(
          "usb|deviceId",
          undefined,
          undefined,
          mockDMK,
        );

        // THEN
        expect(transport.sessionId).toEqual("newSessionId");
        expect(mockDMK.connect).toHaveBeenCalledWith({
          device: discoveredDevice,
          sessionRefresherOptions: { isRefresherDisabled: true },
        });
      });

      it("GIVEN a connected USB device with the same id, WHEN opening its id, THEN it should reuse its session without connecting", async () => {
        // GIVEN
        const mockDMK = createMockDMKWithConnectedDevice();

        // WHEN
        const transport = await DeviceManagementKitHIDTransport.open(
          "usb|deviceId",
          undefined,
          undefined,
          mockDMK,
        );

        // THEN
        expect(transport.sessionId).toEqual("connectedSessionId");
        expect(activeDeviceSessionSubject.next).toHaveBeenCalledWith({ transport });
        expect(mockDMK.listenToAvailableDevices).not.toHaveBeenCalled();
        expect(mockDMK.connect).not.toHaveBeenCalled();
      });

      it("GIVEN a connected USB device with another id, WHEN opening an id, THEN it should reuse its session", async () => {
        // GIVEN
        const mockDMK = createMockDMKWithConnectedDevice();

        // WHEN
        const transport = await DeviceManagementKitHIDTransport.open(
          "usb|otherDeviceId",
          undefined,
          undefined,
          mockDMK,
        );

        // THEN
        expect(transport.sessionId).toEqual("connectedSessionId");
        expect(mockDMK.connect).not.toHaveBeenCalled();
      });
    });
  });

  describe("close", () => {
    it("should just resolve", async () => {
      const mockDMK = createMockDMK();
      jest.mocked(mockDMK.getDeviceSessionState).mockReturnValue(new Observable());
      const transport = new DeviceManagementKitHIDTransport(mockDMK, "session");
      await transport.close();
    });

    it("GIVEN an opened transport, WHEN it closes, THEN it should resume the session refresher it paused on open", async () => {
      // GIVEN
      const mockDMK = createMockDMK();
      const releaseRefresher = jest.fn();
      jest.mocked(mockDMK.disableDeviceSessionRefresher).mockReturnValue(releaseRefresher);
      jest.mocked(mockDMK.getDeviceSessionState).mockReturnValue(new Observable());
      jest
        .mocked(mockDMK.listConnectedDevices)
        .mockReturnValue([
          { id: "usbId", sessionId: "session", transport: rnHidTransportIdentifier },
        ] as ConnectedDevice[]);
      jest.spyOn(activeDeviceSessionSubject, "getValue").mockReturnValue(null);
      const transport = await DeviceManagementKitHIDTransport.open(
        "usbId",
        undefined,
        undefined,
        mockDMK,
      );
      expect(mockDMK.disableDeviceSessionRefresher).toHaveBeenCalledWith({
        sessionId: "session",
        blockerId: "legacy-job",
      });
      expect(releaseRefresher).not.toHaveBeenCalled();

      // WHEN
      await transport.close();

      // THEN
      expect(releaseRefresher).toHaveBeenCalledTimes(1);
    });
  });

  describe("exchange", () => {
    const aUsbDevice = (sessionId: string) =>
      ({ id: `${sessionId}Id`, sessionId, transport: rnHidTransportIdentifier }) as ConnectedDevice;
    const response = {
      data: Uint8Array.from([0x42]),
      statusCode: Uint8Array.from([0x90, 0x00]),
    };

    const givenATransport = (connectedSessionIds: string[], sessionId = "session") => {
      const mockDMK = createMockDMK();
      jest.mocked(mockDMK.getDeviceSessionState).mockReturnValue(new Observable());
      jest
        .mocked(mockDMK.listConnectedDevices)
        .mockReturnValue(connectedSessionIds.map(aUsbDevice));
      jest.mocked(mockDMK.sendApdu).mockResolvedValue(response);
      const transport = new DeviceManagementKitHIDTransport(mockDMK, sessionId);
      return { mockDMK, transport };
    };

    it("should throw an error if its session is gone and none is published", async () => {
      // given
      const { mockDMK, transport } = givenATransport([]);
      jest.spyOn(activeDeviceSessionSubject, "getValue").mockReturnValue(null);

      // when
      const result = transport.exchange(Buffer.from([]));

      // then
      await expect(result).rejects.toEqual(new DisconnectedDevice());
      expect(mockDMK.sendApdu).not.toHaveBeenCalled();
    });

    it("should call dmk sendApdu on its own session and return response", async () => {
      // given
      const { mockDMK, transport } = givenATransport(["session"]);
      jest.mocked(mockDMK.sendApdu).mockResolvedValue({
        data: Uint8Array.from([0x42, 0x21, 0x34, 0x44, 0x54, 0x67, 0x89]),
        statusCode: Uint8Array.from([0x90, 0x00]),
      });
      const abortTimeoutMs = 42;

      // when
      const result = await transport.exchange(Buffer.from([0x43, 0x89, 0x04, 0x30, 0x44]), {
        abortTimeoutMs,
      });

      // then
      expect(mockDMK.sendApdu).toHaveBeenCalledWith({
        sessionId: "session",
        apdu: Uint8Array.from([0x43, 0x89, 0x04, 0x30, 0x44]),
        abortTimeout: abortTimeoutMs,
      });
      expect(result).toEqual(Buffer.from([0x42, 0x21, 0x34, 0x44, 0x54, 0x67, 0x89, 0x90, 0x00]));
    });

    it("GIVEN another transport is published, WHEN it sends an APDU, THEN it lands on its own session", async () => {
      // GIVEN
      const { mockDMK, transport } = givenATransport(["session", "otherSession"]);
      jest.spyOn(activeDeviceSessionSubject, "getValue").mockReturnValue({
        transport: new DeviceManagementKitHIDTransport(mockDMK, "otherSession"),
      });

      // WHEN
      await transport.exchange(Buffer.from([0x01]));

      // THEN
      expect(mockDMK.sendApdu).toHaveBeenCalledWith(
        expect.objectContaining({ sessionId: "session" }),
      );
    });

    it("GIVEN its session dropped and the same device id came back, WHEN it sends an APDU, THEN it adopts the published session", async () => {
      // GIVEN
      const { mockDMK, transport } = givenATransport(["session"]);
      await transport.exchange(Buffer.from([0x01]));
      jest
        .mocked(mockDMK.listConnectedDevices)
        .mockReturnValue([{ ...aUsbDevice("reconnected"), id: aUsbDevice("session").id }]);
      jest.spyOn(activeDeviceSessionSubject, "getValue").mockReturnValue({
        transport: new DeviceManagementKitHIDTransport(mockDMK, "reconnected"),
      });

      // WHEN
      await transport.exchange(Buffer.from([0x02]));

      // THEN
      expect(mockDMK.sendApdu).toHaveBeenLastCalledWith(
        expect.objectContaining({ sessionId: "reconnected" }),
      );
      expect(transport.sessionId).toBe("reconnected");
    });

    it("GIVEN its session dropped and another device is published, WHEN it sends an APDU, THEN it throws", async () => {
      // GIVEN
      const { mockDMK, transport } = givenATransport(["session"]);
      await transport.exchange(Buffer.from([0x01]));
      jest.mocked(mockDMK.listConnectedDevices).mockReturnValue([aUsbDevice("other")]);
      jest.spyOn(activeDeviceSessionSubject, "getValue").mockReturnValue({
        transport: new DeviceManagementKitHIDTransport(mockDMK, "other"),
      });

      // WHEN
      const result = transport.exchange(Buffer.from([0x02]));

      // THEN
      await expect(result).rejects.toEqual(new DisconnectedDevice());
      expect(mockDMK.sendApdu).toHaveBeenCalledTimes(1);
    });

    it("should return an error if dmk sendApdu throws", async () => {
      // given
      const { mockDMK, transport } = givenATransport(["session"]);
      jest.mocked(mockDMK.sendApdu).mockRejectedValue(new Error("SendApdu error"));

      // when
      const result = transport.exchange(Buffer.from([0x43, 0x89, 0x04, 0x30, 0x44]));

      // then
      await expect(result).rejects.toEqual(new Error("SendApdu error"));
    });

    [
      new SendApduEmptyResponseError(),
      new DeviceDisconnectedWhileSendingError(),
      new DeviceDisconnectedBeforeSendingApdu(),
    ].forEach(error => {
      it(`should remap ${error.constructor.name} to DisconnectedDevice`, async () => {
        // given
        const { mockDMK, transport } = givenATransport(["session"]);
        jest.mocked(mockDMK.sendApdu).mockRejectedValue(error);

        // when
        const result = transport.exchange(Buffer.from([0x43, 0x89, 0x04, 0x30, 0x44]));

        // then
        await expect(result).rejects.toEqual(new DisconnectedDevice());
      });
    });
  });

  describe("listenToDisconnect", () => {
    it("should be called on new transport", () => {
      // given
      const mockDMK = createMockDMK();
      jest.mocked(mockDMK.getDeviceSessionState).mockReturnValue(new Observable());
      jest.spyOn(DeviceManagementKitHIDTransport.prototype, "listenToDisconnect");

      // when
      const transport = new DeviceManagementKitHIDTransport(mockDMK, "session");

      // then
      expect(transport.listenToDisconnect).toHaveBeenCalled();
    });

    it("when the device gets disconnected, it should reset activeDeviceSession and emit disconnect", async () => {
      // given
      const mockDMK = createMockDMK();
      const deviceSessionStateSubject = new Subject<DeviceSessionState>();
      jest
        .mocked(mockDMK.getDeviceSessionState)
        .mockReturnValue(deviceSessionStateSubject.asObservable());
      jest.spyOn(activeDeviceSessionSubject, "next");
      const transport = new DeviceManagementKitHIDTransport(mockDMK, "session");
      jest.spyOn(activeDeviceSessionSubject, "getValue").mockReturnValue({ transport });
      jest.spyOn(transport, "emit");

      // when
      deviceSessionStateSubject.next({
        ...aMockedDeviceSessionState,
        deviceStatus: DeviceStatus.NOT_CONNECTED,
      });

      // then
      expect(activeDeviceSessionSubject.next).toHaveBeenCalledWith(null);
      expect(transport.emit).toHaveBeenCalledWith("disconnect");
    });

    it("when the device gets disconnected while another transport is published, it should keep the published session and emit disconnect", async () => {
      // given
      const mockDMK = createMockDMK();
      const deviceSessionStateSubject = new Subject<DeviceSessionState>();
      jest
        .mocked(mockDMK.getDeviceSessionState)
        .mockReturnValueOnce(deviceSessionStateSubject.asObservable())
        .mockReturnValue(new Observable());
      jest.spyOn(activeDeviceSessionSubject, "next");
      const transport = new DeviceManagementKitHIDTransport(mockDMK, "session");
      jest.spyOn(activeDeviceSessionSubject, "getValue").mockReturnValue({
        transport: new DeviceManagementKitHIDTransport(mockDMK, "otherSession"),
      });
      jest.spyOn(transport, "emit");

      // when
      deviceSessionStateSubject.next({
        ...aMockedDeviceSessionState,
        deviceStatus: DeviceStatus.NOT_CONNECTED,
      });

      // then
      expect(activeDeviceSessionSubject.next).not.toHaveBeenCalled();
      expect(transport.emit).toHaveBeenCalledWith("disconnect");
    });

    it("when the device state changes to another state than NOT_CONNECTED, it should not reset activeDeviceSession and not emit disconnect", async () => {
      // given
      const mockDMK = createMockDMK();
      const deviceSessionStateSubject = new Subject<DeviceSessionState>();
      jest
        .mocked(mockDMK.getDeviceSessionState)
        .mockReturnValue(deviceSessionStateSubject.asObservable());
      jest.spyOn(activeDeviceSessionSubject, "next");

      const transport = new DeviceManagementKitHIDTransport(mockDMK, "session");
      jest.spyOn(transport, "emit");

      // when
      deviceSessionStateSubject.next({
        ...aMockedDeviceSessionState,
        deviceStatus: DeviceStatus.BUSY,
      });

      // then
      expect(activeDeviceSessionSubject.next).not.toHaveBeenCalled();
      expect(transport.emit).not.toHaveBeenCalled();
    });

    it("should emit disconnect on complete", async () => {
      // given
      const mockDMK = createMockDMK();
      const deviceSessionStateSubject = new Subject<DeviceSessionState>();
      jest
        .mocked(mockDMK.getDeviceSessionState)
        .mockReturnValue(deviceSessionStateSubject.asObservable());
      const transport = new DeviceManagementKitHIDTransport(mockDMK, "sessionId");
      jest.spyOn(transport, "emit");

      // when
      deviceSessionStateSubject.complete();

      // then
      expect(transport.emit).toHaveBeenCalledWith("disconnect");
    });

    it("should emit disconnect on error", async () => {
      // given
      const mockDMK = createMockDMK();
      const deviceSessionStateSubject = new Subject<DeviceSessionState>();
      jest
        .mocked(mockDMK.getDeviceSessionState)
        .mockReturnValue(deviceSessionStateSubject.asObservable());
      const transport = new DeviceManagementKitHIDTransport(mockDMK, "sessionId");
      jest.spyOn(transport, "emit");

      // when
      deviceSessionStateSubject.error(new Error("error"));

      // then
      expect(transport.emit).toHaveBeenCalledWith("disconnect");
    });
  });
});
