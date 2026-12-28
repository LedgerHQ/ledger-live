import type { DeviceOnboardingPorts } from "./ports";
import { adoptRebootedSession } from "./adoptRebootedSession";
import type { DeviceOnboardingConnection, OnboardingDevice } from "./runTypes";

const rebootedStax: OnboardingDevice = {
  deviceId: "stax-after-reboot",
  deviceName: "Ledger Stax",
  modelId: "stax",
  wired: false,
};

const expectedStax: OnboardingDevice = {
  deviceId: "stax-before-reboot",
  deviceName: "Ledger Stax",
  modelId: "stax",
  wired: false,
};

const otherNanoX: OnboardingDevice = {
  deviceId: "nano-x",
  deviceName: "Ledger Nano X",
  modelId: "nanoX",
  wired: false,
};

function connectionTo(
  sessionId: string,
  device: OnboardingDevice,
): DeviceOnboardingConnection<OnboardingDevice> {
  return {
    dmk: {} as DeviceOnboardingConnection["dmk"],
    sessionId,
    device,
    reportedName: device.deviceName ?? null,
  };
}

function fakePorts(sessionId: string) {
  const ports = {
    openSession: jest.fn(async () => ({
      dmk: {} as DeviceOnboardingConnection["dmk"],
      sessionId,
      deviceModelId: "stax" as never,
    })),
    currentSessionId: () => sessionId,
    closeSession: jest.fn(async () => undefined),
  };
  return ports satisfies DeviceOnboardingPorts;
}

describe("adoptRebootedSession", () => {
  it("adopts any connection when no reboot is expected", async () => {
    const ports = fakePorts("session-1");
    const releaseRejected = jest.fn(async () => undefined);

    const result = await adoptRebootedSession({
      connection: connectionTo("session-1", otherNanoX),
      createPorts: () => ports,
      releaseRejected,
    });

    expect(result).toMatchObject({ status: "adopted", device: otherNanoX });
    expect(ports.openSession).toHaveBeenCalledTimes(1);
    expect(releaseRejected).not.toHaveBeenCalled();
  });

  it("adopts the device that rebooted and opens its session", async () => {
    const ports = fakePorts("session-2");

    const result = await adoptRebootedSession({
      connection: connectionTo("session-2", rebootedStax),
      createPorts: () => ports,
      expectation: { expectedDevice: expectedStax, releasedSessionId: "session-1" },
      releaseRejected: jest.fn(async () => undefined),
    });

    expect(result).toMatchObject({ status: "adopted", device: rebootedStax });
    expect(ports.openSession).toHaveBeenCalledTimes(1);
  });

  it("rejects another device before opening it, so it is never published", async () => {
    const createPorts = jest.fn(() => fakePorts("session-3"));
    const releaseRejected = jest.fn(async () => undefined);

    const result = await adoptRebootedSession({
      connection: connectionTo("session-3", otherNanoX),
      createPorts,
      expectation: { expectedDevice: expectedStax, releasedSessionId: null },
      releaseRejected,
    });

    expect(result).toEqual({ status: "rejected", reason: "different-device" });
    expect(createPorts).not.toHaveBeenCalled();
    expect(releaseRejected).toHaveBeenCalledWith(
      expect.objectContaining({ sessionId: "session-3" }),
    );
  });

  it("rejects every connection when the device before the reboot is not known", async () => {
    const result = await adoptRebootedSession({
      connection: connectionTo("session-4", rebootedStax),
      createPorts: () => fakePorts("session-4"),
      expectation: { expectedDevice: null, releasedSessionId: null },
      releaseRejected: jest.fn(async () => undefined),
    });

    expect(result).toEqual({ status: "rejected", reason: "different-device" });
  });

  it("rejects the session the host released for the reboot", async () => {
    const releaseRejected = jest.fn(async () => undefined);

    const result = await adoptRebootedSession({
      connection: connectionTo("session-released", rebootedStax),
      createPorts: () => fakePorts("session-released"),
      expectation: { expectedDevice: expectedStax, releasedSessionId: "session-released" },
      releaseRejected,
    });

    expect(result).toEqual({ status: "rejected", reason: "reused-session" });
    expect(releaseRejected).toHaveBeenCalledTimes(1);
  });

  it("does not open the session when the caller already moved on", async () => {
    const createPorts = jest.fn(() => fakePorts("session-5"));
    const releaseRejected = jest.fn(async () => undefined);

    const result = await adoptRebootedSession({
      connection: connectionTo("session-5", rebootedStax),
      createPorts,
      expectation: { expectedDevice: expectedStax, releasedSessionId: null },
      releaseRejected,
      isStale: () => true,
    });

    expect(result).toEqual({ status: "stale" });
    expect(createPorts).not.toHaveBeenCalled();
    expect(releaseRejected).toHaveBeenCalledWith(
      expect.objectContaining({ sessionId: "session-5" }),
    );
  });

  it("closes the ports when the caller moved on while the session was opening", async () => {
    let stale = false;
    const ports = fakePorts("session-5");
    ports.openSession.mockImplementationOnce(async () => {
      stale = true;
      return {
        dmk: {} as DeviceOnboardingConnection["dmk"],
        sessionId: "session-5",
        deviceModelId: "stax" as never,
      };
    });

    const result = await adoptRebootedSession({
      connection: connectionTo("session-5", rebootedStax),
      createPorts: () => ports,
      expectation: { expectedDevice: expectedStax, releasedSessionId: null },
      releaseRejected: jest.fn(async () => undefined),
      isStale: () => stale,
    });

    expect(result).toEqual({ status: "stale" });
    expect(ports.closeSession).toHaveBeenCalledTimes(1);
  });

  it("closes the ports and rethrows when opening the session fails", async () => {
    const ports = fakePorts("session-6");
    const failure = new Error("open failed");
    ports.openSession.mockRejectedValueOnce(failure);

    await expect(
      adoptRebootedSession({
        connection: connectionTo("session-6", rebootedStax),
        createPorts: () => ports,
        releaseRejected: jest.fn(async () => undefined),
      }),
    ).rejects.toBe(failure);
    expect(ports.closeSession).toHaveBeenCalledTimes(1);
  });
});
