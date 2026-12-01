/**
 * @jest-environment jsdom
 */
import { CommandResultFactory, DeviceModelId } from "@ledgerhq/device-management-kit";
import { act, renderHook } from "@testing-library/react";
import { NEVER, Subject } from "rxjs";
import { settle } from "../__tests__/actorHarness";
import type { DeviceOnboardingPorts } from "../ports";
import { createFakeOnboardingDmk } from "../tests/fakeDmk";
import { createOsVersionResponse } from "../tests/osVersionResponse";
import type {
  DeviceOnboardingConnection,
  DeviceOnboardingConnectionEvent,
  DeviceOnboardingConnectRequest,
  OnboardingDevice,
} from "./types";
import { useDeviceOnboardingSession } from "./useDeviceOnboardingSession";

const stax: OnboardingDevice = {
  deviceId: "stax-id",
  deviceName: "Ledger Stax 1A2B",
  modelId: "stax",
  wired: false,
};

function createHarness() {
  const fake = createFakeOnboardingDmk({
    osVersion: [
      CommandResultFactory({
        data: createOsVersionResponse({
          onboardingState: "welcome-screen-1",
          numberOfWords: 24,
          currentWordIndex: 0,
        }),
      }),
    ],
  });
  Object.assign(fake.dmk, { getDeviceSessionState: () => NEVER });

  const connectionEvents = new Subject<DeviceOnboardingConnectionEvent>();
  const requests: DeviceOnboardingConnectRequest[] = [];
  const connector = {
    connect: (request: DeviceOnboardingConnectRequest) => {
      requests.push(request);
      return connectionEvents;
    },
  };
  const closeSession = jest.fn(async () => undefined);
  const createPorts = (connection: DeviceOnboardingConnection): DeviceOnboardingPorts => ({
    openSession: async () => ({
      dmk: connection.dmk,
      sessionId: connection.sessionId,
      deviceModelId: DeviceModelId.STAX,
    }),
    currentSessionId: () => connection.sessionId,
    closeSession,
  });
  const onLeave = jest.fn();
  const connection: DeviceOnboardingConnection = {
    dmk: fake.dmk,
    sessionId: "session-1",
    device: stax,
    displayName: "Ledger Stax",
  };

  const rendered = renderHook(() =>
    useDeviceOnboardingSession({
      dmk: fake.dmk,
      connector,
      createPorts,
      onLeave,
      offerSync: false,
      connectUnseededDevice: true,
      connectSeededDevice: false,
    }),
  );
  const emit = async (event: DeviceOnboardingConnectionEvent) => {
    act(() => connectionEvents.next(event));
    await act(() => settle());
  };

  return { ...rendered, connection, requests, emit, closeSession, fake };
}

describe("useDeviceOnboardingSession", () => {
  it("starts the machine on the connection the connector reports", async () => {
    const { result, connection, emit } = createHarness();

    act(() => result.current.connect());
    expect(result.current.status).toBe("connecting");
    await emit({ type: "connected", connection });

    expect(result.current.status).toBe("running");
    expect(result.current.state).toBe("awaitingStart");
    expect(result.current.device).toEqual({
      name: "Ledger Stax",
      modelId: String(DeviceModelId.STAX),
      sessionId: "session-1",
      wired: false,
    });
    expect(result.current.liveDevice).toEqual(stax);
  });

  it("asks the connector for the paired device", () => {
    const { result, requests } = createHarness();

    act(() => result.current.connect("paired-id"));

    expect(requests).toEqual([{ pairedDeviceId: "paired-id" }]);
  });

  it("shows the reason a connection failed", async () => {
    const { result, emit } = createHarness();

    act(() => result.current.connect());
    await emit({ type: "failed", reason: "no-known-device" });

    expect(result.current.error).toBe("no-known-device");
    expect(result.current.status).toBe("idle");
  });

  it("runs the connector's retry instead of connecting again", async () => {
    const { result, requests, emit } = createHarness();
    const retry = jest.fn();
    act(() => result.current.connect());
    await emit({ type: "failed", reason: "ble-pairing-refused", retry });

    act(() => result.current.connect());

    expect(retry).toHaveBeenCalledTimes(1);
    expect(requests).toHaveLength(1);
    expect(result.current.status).toBe("connecting");
    expect(result.current.error).toBeNull();
  });

  it("refuses to connect without a Device Management Kit", () => {
    const fake = createFakeOnboardingDmk();
    const connect = jest.fn();
    const { result } = renderHook(() =>
      useDeviceOnboardingSession({
        dmk: null,
        connector: { connect },
        createPorts: () => ({
          openSession: jest.fn(),
          currentSessionId: () => "session-1",
          closeSession: jest.fn(),
        }),
        onLeave: jest.fn(),
        offerSync: false,
        connectUnseededDevice: true,
        connectSeededDevice: false,
      }),
    );

    act(() => result.current.connect());

    expect(result.current.error).toBe("Device Management Kit is unavailable");
    expect(connect).not.toHaveBeenCalled();
    expect(fake.sendCommand).not.toHaveBeenCalled();
  });

  it("starts the machine on a connection the host adopts", async () => {
    const { result, connection } = createHarness();

    act(() => result.current.adopt(connection));
    await act(() => settle());

    expect(result.current.status).toBe("running");
    expect(result.current.liveDevice).toEqual(stax);
  });

  it("goes back to idle and closes the session when the run is discarded", async () => {
    const { result, connection, closeSession } = createHarness();
    act(() => result.current.adopt(connection));
    await act(() => settle());

    act(() => result.current.discard());

    expect(result.current.status).toBe("idle");
    expect(result.current.state).toBeNull();
    expect(result.current.liveDevice).toBeNull();
    expect(closeSession).toHaveBeenCalled();
  });

  it("does nothing to reconnect when the machine is not waiting for an update", async () => {
    const { result, connection, requests } = createHarness();
    act(() => result.current.adopt(connection));
    await act(() => settle());

    act(() => result.current.reconnectAfterUpdate());
    await act(() => settle());

    expect(requests).toEqual([]);
    expect(result.current.status).toBe("running");
  });
});
