import type { Device } from "@ledgerhq/live-common/hw/actions/types";
import { DeviceManagementKitTransport } from "@ledgerhq/live-dmk-desktop";
import { activeDeviceSessionSubject } from "@ledgerhq/live-dmk-shared";
import { createDeviceOnboardingConnector } from "./deviceConnector";
import {
  createDeviceOnboardingPorts,
  markHostCreatedSession,
  releaseTransport,
  releaseUnopenedConnection,
} from "./ports";

const transportConstructor = jest.fn();
const dmkDisconnect = jest.fn();
const getConnectedDevice = jest.fn();

jest.mock("@ledgerhq/live-dmk-desktop", () => ({
  DeviceManagementKitTransport: class {
    sessionId: string;
    dmk: unknown;

    constructor(dmk: unknown, sessionId: string) {
      transportConstructor(dmk, sessionId);
      this.dmk = dmk;
      this.sessionId = sessionId;
    }
  },
}));

const dmk = {
  getConnectedDevice: (input: { sessionId: string }) => getConnectedDevice(input),
  disconnect: (input: { sessionId: string }) => dmkDisconnect(input),
};

const connection = {
  dmk: dmk as never,
  sessionId: "session-1",
  reportedName: "Nano X 1A2B",
  device: {
    deviceId: "nano-x-id",
    deviceName: "Nano X 1A2B",
    modelId: "nanoX",
    wired: true,
  } as Device,
};

beforeEach(() => {
  jest.clearAllMocks();
  dmkDisconnect.mockResolvedValue(undefined);
  getConnectedDevice.mockReturnValue({ modelId: "nanoX" });
  activeDeviceSessionSubject.next(null);
});

describe("createDeviceOnboardingPorts", () => {
  it.each([
    { isNewSession: true, disconnects: true },
    { isNewSession: false, disconnects: false },
  ])(
    "should disconnect an adopted session on close only when it is new: $isNewSession",
    async ({ isNewSession, disconnects }) => {
      const sessionId = `adopted-${isNewSession}`;
      const connector = createDeviceOnboardingConnector({ isMockServerEnabled: false });
      const adopted = connector.adopt(
        {
          dmk: dmk as never,
          sessionId,
          connectedDevice: { id: "nano-x-id", modelId: "nanoX", name: "Nano X 1A2B" } as never,
          compatDeviceId: "nano-x-id",
          compatDeviceName: "Nano X 1A2B",
          compatDeviceWired: true,
        },
        { isNewSession },
      );
      const ports = createDeviceOnboardingPorts(adopted);

      await ports.openSession();
      await ports.closeSession();

      if (disconnects) expect(dmkDisconnect).toHaveBeenCalledWith({ sessionId });
      else expect(dmkDisconnect).not.toHaveBeenCalled();
    },
  );

  it("should publish a new transport for the connection when no session is active", async () => {
    const ports = createDeviceOnboardingPorts(connection);

    await ports.openSession();

    expect(transportConstructor).toHaveBeenCalledWith(dmk, "session-1");
    expect(activeDeviceSessionSubject.value?.sessionId).toBe("session-1");
  });

  it("should reuse the published transport when it already holds the connection session", async () => {
    const published = new DeviceManagementKitTransport(dmk as never, "session-1");
    activeDeviceSessionSubject.next({ sessionId: "session-1", transport: published as never });
    transportConstructor.mockClear();
    const ports = createDeviceOnboardingPorts(connection);

    await ports.openSession();

    expect(transportConstructor).not.toHaveBeenCalled();
    expect(activeDeviceSessionSubject.value?.transport).toBe(published);
  });

  it("should report the DMK model id of the connected device", async () => {
    getConnectedDevice.mockReturnValue({ modelId: "flex" });
    const ports = createDeviceOnboardingPorts(connection);

    const session = await ports.openSession();

    expect(session.deviceModelId).toBe("flex");
  });

  it("should report its own session before opening, even when another session is published", () => {
    const other = new DeviceManagementKitTransport(dmk as never, "other-session");
    activeDeviceSessionSubject.next({ sessionId: "other-session", transport: other as never });
    const ports = createDeviceOnboardingPorts(connection);

    expect(ports.currentSessionId()).toBe("session-1");
  });

  it("should report the session of the transport it holds once opened", async () => {
    const ports = createDeviceOnboardingPorts(connection);
    await ports.openSession();
    const other = new DeviceManagementKitTransport(dmk as never, "other-session");
    activeDeviceSessionSubject.next({ sessionId: "other-session", transport: other as never });

    expect(ports.currentSessionId()).toBe("session-1");
  });

  it("should disconnect and unpublish the session the host created when it closes", async () => {
    markHostCreatedSession("session-1");
    const ports = createDeviceOnboardingPorts(connection);
    await ports.openSession();

    await ports.closeSession();

    expect(dmkDisconnect).toHaveBeenCalledWith({ sessionId: "session-1" });
    expect(activeDeviceSessionSubject.value).toBeNull();
  });

  it("should leave a reused session connected and published when it closes", async () => {
    const published = new DeviceManagementKitTransport(dmk as never, "session-1");
    activeDeviceSessionSubject.next({ sessionId: "session-1", transport: published as never });
    const ports = createDeviceOnboardingPorts(connection);
    await ports.openSession();

    await ports.closeSession();

    expect(dmkDisconnect).not.toHaveBeenCalled();
    expect(activeDeviceSessionSubject.value?.transport).toBe(published);
  });

  it("should leave the session to the newer holder when an older one closes late", async () => {
    markHostCreatedSession("session-1");
    const older = createDeviceOnboardingPorts(connection);
    await older.openSession();
    const newer = createDeviceOnboardingPorts(connection);
    await newer.openSession();

    await older.closeSession();

    expect(dmkDisconnect).not.toHaveBeenCalled();
    expect(activeDeviceSessionSubject.value?.sessionId).toBe("session-1");

    await newer.closeSession();

    expect(dmkDisconnect).toHaveBeenCalledTimes(1);
    expect(activeDeviceSessionSubject.value).toBeNull();
  });

  it("should release the host-created session even when its transport changed session id", async () => {
    markHostCreatedSession("session-1");
    const ports = createDeviceOnboardingPorts(connection);
    await ports.openSession();
    const held = activeDeviceSessionSubject.value?.transport as DeviceManagementKitTransport;
    held.sessionId = "session-2";

    await ports.closeSession();

    expect(dmkDisconnect).toHaveBeenCalledWith({ sessionId: "session-2" });
    expect(activeDeviceSessionSubject.value).toBeNull();
  });

  it("should not release a transport that a ports instance still holds", async () => {
    markHostCreatedSession("session-1");
    const ports = createDeviceOnboardingPorts(connection);
    await ports.openSession();
    const held = activeDeviceSessionSubject.value?.transport as DeviceManagementKitTransport;

    await releaseTransport(held);

    expect(dmkDisconnect).not.toHaveBeenCalled();
    expect(activeDeviceSessionSubject.value?.transport).toBe(held);

    await ports.closeSession();

    expect(dmkDisconnect).toHaveBeenCalledWith({ sessionId: "session-1" });
  });

  it("should consume the host-created session marker when reusing a published transport", async () => {
    markHostCreatedSession("session-1");
    const published = new DeviceManagementKitTransport(dmk as never, "session-1");
    activeDeviceSessionSubject.next({ sessionId: "session-1", transport: published as never });
    const ports = createDeviceOnboardingPorts(connection);

    await ports.openSession();
    await releaseUnopenedConnection(connection);

    expect(dmkDisconnect).not.toHaveBeenCalled();
    expect(activeDeviceSessionSubject.value?.transport).toBe(published);

    await ports.closeSession();

    expect(dmkDisconnect).toHaveBeenCalledWith({ sessionId: "session-1" });
    expect(activeDeviceSessionSubject.value).toBeNull();
  });

  it("should do nothing when closing a session that was never opened", async () => {
    const ports = createDeviceOnboardingPorts(connection);

    await ports.closeSession();

    expect(dmkDisconnect).not.toHaveBeenCalled();
  });
});

describe("releaseUnopenedConnection", () => {
  it("should disconnect a host-created session rejected or stale before opening", async () => {
    markHostCreatedSession("session-1");

    await releaseUnopenedConnection(connection);

    expect(dmkDisconnect).toHaveBeenCalledWith({ sessionId: "session-1" });

    // A second release is a no-op once the session marker has been consumed.
    await releaseUnopenedConnection(connection);

    expect(dmkDisconnect).toHaveBeenCalledTimes(1);
  });

  it("should unpublish a matching published transport when releasing a host-created session", async () => {
    markHostCreatedSession("session-1");
    const published = new DeviceManagementKitTransport(dmk as never, "session-1");
    activeDeviceSessionSubject.next({ sessionId: "session-1", transport: published as never });

    await releaseUnopenedConnection(connection);

    expect(activeDeviceSessionSubject.value).toBeNull();
    expect(dmkDisconnect).toHaveBeenCalledWith({ sessionId: "session-1" });
  });

  it("should leave a reused session connected when released before opening", async () => {
    await releaseUnopenedConnection(connection);

    expect(dmkDisconnect).not.toHaveBeenCalled();
  });
});
