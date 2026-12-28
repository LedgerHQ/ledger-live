/**
 * @jest-environment jsdom
 */
import {
  CommandResultFactory,
  DeviceBusyError,
  DeviceModelId,
  DeviceStatus,
} from "@ledgerhq/device-management-kit";
import { act, renderHook, waitFor } from "@testing-library/react";
import { Subject } from "rxjs";
import { settle } from "./__tests__/actorHarness";
import {
  deviceDisconnected,
  handoverScript,
  os,
  passingChecks,
  seeded,
  stepChanged,
  unseeded,
} from "./__tests__/machineHarness";
import type { DeviceOnboardingPorts } from "./ports";
import { createFakeOnboardingDmk, type OnboardingDmkScript } from "./tests/fakeDmk";
import { createOsVersionResponse } from "./tests/osVersionResponse";
import { createSessionStream } from "./tests/testStream";
import { OnboardingStep } from "./types";
import type {
  DeviceOnboardingConnection,
  DeviceOnboardingConnectionEvent,
  DeviceOnboardingConnectRequest,
  OnboardingDevice,
} from "./runTypes";
import { useDeviceOnboardingRun } from "./useDeviceOnboardingRun";

const stax: OnboardingDevice = {
  deviceId: "stax-id",
  deviceName: "Ledger Stax 1A2B",
  modelId: "stax",
  wired: false,
};

const welcomeScript: OnboardingDmkScript = {
  osVersion: [
    CommandResultFactory({
      data: createOsVersionResponse({
        onboardingState: "welcome-screen-1",
        numberOfWords: 24,
        currentWordIndex: 0,
      }),
    }),
  ],
};

type HarnessOptions = {
  script?: OnboardingDmkScript;
  offerSync?: boolean;
  defersSyncOffer?: boolean;
  openSession?: () => Promise<void>;
};

function createHarness({
  script = welcomeScript,
  openSession,
  offerSync = false,
  defersSyncOffer,
}: HarnessOptions = {}) {
  const fake = createFakeOnboardingDmk(script);
  const disconnect = jest.fn(async () => undefined);
  const session = createSessionStream();
  Object.assign(fake.dmk, { getDeviceSessionState: () => session.events, disconnect });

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
    openSession: async () => {
      await openSession?.();
      return {
        dmk: connection.dmk,
        sessionId: connection.sessionId,
        deviceModelId: DeviceModelId.STAX,
      };
    },
    currentSessionId: () => connection.sessionId,
    closeSession,
  });
  const releaseRejected = jest.fn(async (_connection: DeviceOnboardingConnection) => undefined);
  const leaveOnboarding = jest.fn();
  const connection: DeviceOnboardingConnection = {
    dmk: fake.dmk,
    sessionId: "session-1",
    device: stax,
    reportedName: "Ledger Stax",
  };

  const rendered = renderHook(() =>
    useDeviceOnboardingRun({
      dmk: fake.dmk,
      connector,
      createPorts,
      releaseRejectedConnection: releaseRejected,
      leaveOnboarding,
      flags: { offerSync, connectUnseededDevice: true, connectSeededDevice: offerSync },
      defersSyncOffer,
    }),
  );
  const emit = async (event: DeviceOnboardingConnectionEvent) => {
    act(() => connectionEvents.next(event));
    await act(() => settle());
  };

  const connectionTo = (sessionId: string, device: OnboardingDevice = stax) => ({
    ...connection,
    sessionId,
    device,
  });

  return {
    ...rendered,
    connection,
    connectionTo,
    connectionEvents,
    session,
    requests,
    emit,
    closeSession,
    disconnect,
    releaseRejected,
    leaveOnboarding,
    fake,
  };
}

async function handedOver() {
  const harness = createHarness({ script: handoverScript([os(unseeded)]) });
  const { result, connection } = harness;
  act(() => result.current.adopt(connection));
  await act(() => settle());
  act(() => {
    result.current.send({ type: "CONTINUE" });
  });
  await act(() => settle());
  act(() => {
    result.current.send({ type: "USER_ACCEPT" });
  });
  await act(() => settle());
  expect(result.current.state).toBe("checks.firmwareUpdateDelegated");
  return harness;
}

describe("useDeviceOnboardingRun", () => {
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

  it("connects to the new target instead of retrying the previous one", async () => {
    const { result, requests, emit } = createHarness();
    const retry = jest.fn();
    act(() => result.current.connect("device-a"));
    await emit({ type: "failed", reason: "ble-pairing-refused", retry });

    act(() => result.current.connect("device-b"));

    expect(retry).not.toHaveBeenCalled();
    expect(requests).toEqual([{ pairedDeviceId: "device-a" }, { pairedDeviceId: "device-b" }]);
    expect(result.current.status).toBe("connecting");
  });

  it("retries the same target once, then connects again on the next call", async () => {
    const { result, requests, emit } = createHarness();
    const retry = jest.fn();
    act(() => result.current.connect("device-a"));
    await emit({ type: "failed", reason: "ble-pairing-refused", retry });

    act(() => result.current.connect("device-a"));
    act(() => result.current.connect("device-a"));

    expect(retry).toHaveBeenCalledTimes(1);
    expect(requests).toEqual([{ pairedDeviceId: "device-a" }, { pairedDeviceId: "device-a" }]);
  });

  it("refuses to connect without a Device Management Kit", () => {
    const fake = createFakeOnboardingDmk();
    const connect = jest.fn();
    const { result } = renderHook(() =>
      useDeviceOnboardingRun({
        dmk: null,
        connector: { connect },
        createPorts: () => ({
          openSession: jest.fn(),
          currentSessionId: () => "session-1",
          closeSession: jest.fn(),
        }),
        releaseRejectedConnection: jest.fn(async () => undefined),
        leaveOnboarding: jest.fn(),
        flags: { offerSync: false, connectUnseededDevice: true, connectSeededDevice: false },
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

  it("shows an error when the connector's stream breaks", () => {
    const { result, connectionEvents } = createHarness();
    act(() => result.current.connect());

    act(() => connectionEvents.error(new Error("stream broke")));

    expect(result.current.error).toBe("Unable to connect to the device");
    expect(result.current.status).toBe("idle");
  });

  it("shows an error when the session cannot be opened", async () => {
    const { result, connection, closeSession } = createHarness({
      openSession: async () => {
        throw new Error("no session");
      },
    });

    act(() => result.current.adopt(connection));
    await act(() => settle());

    expect(result.current.error).toBe("Unable to start device onboarding");
    expect(result.current.status).toBe("idle");
    expect(closeSession).toHaveBeenCalled();
  });

  it("keeps the run and moves to the new session when the host adopts another connection", async () => {
    const { result, connection, connectionTo } = createHarness();
    act(() => result.current.adopt(connection));
    await act(() => settle());

    act(() => result.current.adopt(connectionTo("session-2")));
    await act(() => settle());

    expect(result.current.device?.sessionId).toBe("session-2");
    expect(result.current.status).toBe("running");
    expect(result.current.actorRef.current).not.toBeNull();
  });

  it("restarts the machine when another Ledger connects after the first one was lost", async () => {
    const { result, connection, connectionTo } = createHarness();
    act(() => result.current.adopt(connection));
    await act(() => settle());
    expect(result.current.snapshot?.context.deviceId).toBe("stax-id");

    act(() => result.current.adopt(connectionTo("session-2", { ...stax, deviceId: "other-id" })));
    await act(() => settle());

    expect(result.current.snapshot?.context.deviceId).toBe("other-id");
    expect(result.current.device?.sessionId).toBe("session-2");
  });

  it("should keep the busy prompt and reconnect when the session reports a disconnect after the read retries", async () => {
    const disconnected = { throws: deviceDisconnected.fails };
    const { result, connection, connectionTo, session, leaveOnboarding } = createHarness({
      script: {
        osVersion: [
          { throws: new DeviceBusyError() },
          disconnected,
          disconnected,
          disconnected,
          os(unseeded),
        ],
      },
    });
    act(() => result.current.adopt(connection));
    await act(() => settle());
    expect(result.current.state).toBe("deviceBusy");

    await waitFor(() => expect(result.current.snapshot?.value).toBe("deviceBusyFailurePending"), {
      timeout: 3500,
    });
    expect(result.current.state).toBe("deviceBusy");
    act(() => session.set(DeviceStatus.NOT_CONNECTED));
    expect(result.current.state).toBe("awaitingSession");
    expect(result.current.device).toBeNull();

    act(() => result.current.adopt(connectionTo("session-2")));
    await act(() => settle());
    act(() => result.current.send({ type: "SESSION_READY" }));
    await act(() => settle());
    expect(result.current.state).toBe("awaitingStart");
    expect(leaveOnboarding).not.toHaveBeenCalled();
  });

  it("leaves the machine waiting for the host's SESSION_READY when the same Ledger comes back after the transport was lost", async () => {
    const { result, connection, connectionTo } = createHarness();
    act(() => result.current.adopt(connection));
    await act(() => settle());
    act(() => {
      result.current.send({ type: "TRANSPORT_LOST" });
    });
    await act(() => settle());
    expect(result.current.state).toBe("awaitingSession");

    act(() => result.current.adopt(connectionTo("session-2")));
    await act(() => settle());

    expect(result.current.state).toBe("awaitingSession");
    expect(result.current.device?.sessionId).toBe("session-2");
    expect(result.current.sendableEvents).toContainEqual({ event: { type: "SESSION_READY" } });
  });

  it("keeps the machine when the same Ledger comes back on a new session", async () => {
    const { result, connection, connectionTo } = createHarness();
    act(() => result.current.adopt(connection));
    await act(() => settle());
    const actor = result.current.actorRef.current;

    act(() => result.current.adopt(connectionTo("session-2")));
    await act(() => settle());

    expect(result.current.actorRef.current).toBe(actor);
    expect(result.current.device?.sessionId).toBe("session-2");
  });

  it("should clear the device when it disconnects during a deferred unseeded exit", async () => {
    const { result, connection, emit, connectionEvents, session, leaveOnboarding } = createHarness({
      script: { ...welcomeScript, ...passingChecks },
    });
    act(() => result.current.connect());
    await emit({ type: "connected", connection });
    act(() => {
      result.current.send({ type: "CONTINUE" });
    });
    await act(() => settle());
    act(() => {
      result.current.send({ type: "CONTINUE" });
      result.current.send(stepChanged(OnboardingStep.NewDevice));
      result.current.send(stepChanged(OnboardingStep.Ready, { isOnboarded: true }));
    });
    await act(() => settle());
    expect(result.current.state).toBe("done");
    expect(result.current.device?.sessionId).toBe(connection.sessionId);
    expect(connectionEvents.observed).toBe(false);

    act(() => session.set(DeviceStatus.NOT_CONNECTED));

    expect(result.current.device).toBeNull();
    expect(session.watched).toBe(false);
    expect(result.current.status).toBe("running");
    expect(result.current.exit?.reason).toBe("completed");
    expect(leaveOnboarding).toHaveBeenCalledTimes(1);
  });

  describe("with a seeded device that offers Ledger Sync", () => {
    async function reachSyncOffer(defersSyncOffer: boolean) {
      const harness = createHarness({
        script: { osVersion: [os(seeded)], ...passingChecks },
        offerSync: true,
        defersSyncOffer,
      });
      act(() => harness.result.current.adopt(harness.connection));
      await act(() => settle());
      act(() => {
        harness.result.current.send({ type: "CONTINUE" });
      });
      await act(() => settle());
      act(() => {
        harness.result.current.send({ type: "CONTINUE" });
      });
      await act(() => settle());
      return harness;
    }

    it("keeps the run open for the host when the host shows the offer", async () => {
      const { result, leaveOnboarding, session } = await reachSyncOffer(true);

      expect(leaveOnboarding).toHaveBeenCalledWith("offerLedgerSync", expect.anything());
      expect(result.current.state).toBe("syncOffer");
      expect(result.current.status).toBe("running");
      expect(session.watched).toBe(true);
    });

    it("exits the run when the app takes the offer itself", async () => {
      const { result, leaveOnboarding, session } = await reachSyncOffer(false);

      expect(leaveOnboarding).toHaveBeenCalledWith("offerLedgerSync", expect.anything());
      expect(result.current.status).toBe("exited");
      expect(session.watched).toBe(false);
    });
  });

  it("leaves through the host when the user quits, and reports the exit", async () => {
    const { result, connection, leaveOnboarding, session } = createHarness();
    act(() => result.current.adopt(connection));
    await act(() => settle());

    act(() => {
      result.current.send({ type: "QUIT" });
    });
    await act(() => settle());

    expect(leaveOnboarding).toHaveBeenCalledWith("userQuit", expect.objectContaining({}));
    expect(result.current.status).toBe("exited");
    expect(result.current.exit?.reason).toBe("userQuit");
    expect(session.watched).toBe(false);
  });

  type Harness = ReturnType<typeof createHarness>;

  it.each([
    ["unmount", ({ unmount }: Harness) => unmount()],
    ["discard", ({ result }: Harness) => result.current.discard()],
    ["reset", ({ result }: Harness) => result.current.reset()],
  ])(
    "keeps the session open on %s until the device answers the early check exit",
    async (_name, leave) => {
      const harness = createHarness();
      const { result, connection, closeSession, fake } = harness;
      act(() => result.current.adopt(connection));
      await act(() => settle());
      act(() => {
        result.current.send({ type: "CONTINUE" });
      });
      await act(() => settle());
      let answerExit = (): void => undefined;
      fake.sendCommand.mockReturnValueOnce(
        new Promise(resolve => {
          answerExit = () => resolve(CommandResultFactory({ data: undefined }));
        }),
      );
      act(() => {
        result.current.send({ type: "QUIT" });
      });

      act(() => leave(harness));
      await act(() => settle());
      expect(closeSession).not.toHaveBeenCalled();

      answerExit();
      await act(() => settle());
      expect(closeSession).toHaveBeenCalledTimes(1);
    },
  );

  it("closes the session and goes back to idle when it is reset", async () => {
    const { result, connection, closeSession } = createHarness();
    act(() => result.current.adopt(connection));
    await act(() => settle());

    act(() => result.current.reset());
    await act(() => settle());

    expect(result.current.status).toBe("idle");
    expect(result.current.state).toBeNull();
    expect(closeSession).toHaveBeenCalled();
  });

  describe("when the OS update is handed over", () => {
    it("releases the old session, then asks the connector for the updated device only", async () => {
      const { result, requests, disconnect } = await handedOver();

      act(() => result.current.reconnectAfterUpdate());
      await act(() => settle());

      expect(result.current.state).toBe("awaitingSessionAfterFirmwareUpdate");
      expect(result.current.device).toBeNull();
      expect(disconnect).toHaveBeenCalledWith({ sessionId: "session-1" });
      expect(requests).toEqual([{ pairedDeviceId: undefined, expectedDevice: stax }]);
    });

    it("picks the run up again when the updated device returns on a new session", async () => {
      const { result, emit, connectionTo } = await handedOver();
      act(() => result.current.reconnectAfterUpdate());
      await act(() => settle());

      await emit({
        type: "connected",
        connection: connectionTo("session-2", { ...stax, deviceId: "new-ble", deviceName: "1A2B" }),
      });

      expect(result.current.error).toBeNull();
      expect(result.current.device?.sessionId).toBe("session-2");
      expect(result.current.state).not.toBe("awaitingSessionAfterFirmwareUpdate");
      expect(result.current.status).toBe("running");
    });

    it("keeps the run when the rebooted device later reconnects as an ordinary reconnection", async () => {
      const { result, emit, connectionTo } = await handedOver();
      const rebooted = { ...stax, deviceId: "new-ble", deviceName: "1A2B" };
      act(() => result.current.reconnectAfterUpdate());
      await act(() => settle());
      await emit({ type: "connected", connection: connectionTo("session-2", rebooted) });
      const actor = result.current.actorRef.current;

      act(() => result.current.adopt(connectionTo("session-3", rebooted)));
      await act(() => settle());

      expect(result.current.actorRef.current).toBe(actor);
      expect(result.current.device?.sessionId).toBe("session-3");
    });

    it("refuses the old session when it comes back", async () => {
      const { result, emit, connection } = await handedOver();
      act(() => result.current.reconnectAfterUpdate());
      await act(() => settle());

      await emit({ type: "connected", connection });

      expect(result.current.error).toBe("Unable to reconnect to the device");
      expect(result.current.device).toBeNull();
      expect(result.current.state).toBe("awaitingSessionAfterFirmwareUpdate");
    });

    it("refuses another device and releases it through the host", async () => {
      const { result, emit, connectionTo, releaseRejected, fake } = await handedOver();
      act(() => result.current.reconnectAfterUpdate());
      await act(() => settle());

      await emit({
        type: "connected",
        connection: connectionTo("session-2", {
          deviceId: "other",
          deviceName: "Ledger Nano X 9F9F",
          modelId: "nanoX",
          wired: false,
        }),
      });

      expect(result.current.error).toBe("Unable to reconnect to the device");
      expect(releaseRejected).toHaveBeenCalledWith(
        expect.objectContaining({ sessionId: "session-2" }),
      );
      expect(fake.dmk.disconnect).not.toHaveBeenCalledWith({ sessionId: "session-2" });
    });

    it("drops the run when the user leaves while the update reconnection is pending", async () => {
      const { result } = await handedOver();
      act(() => result.current.reconnectAfterUpdate());
      await act(() => settle());

      act(() => result.current.abortFirmwareReconnect());
      await act(() => settle());

      expect(result.current.status).toBe("idle");
      expect(result.current.state).toBeNull();
      expect(result.current.liveDevice).toBeNull();
    });

    it("does not throw while replacing a ready connection during an async closeSession", async () => {
      const { result, emit, connectionTo, closeSession } = await handedOver();
      const rebooted = { ...stax, deviceId: "new-ble", deviceName: "1A2B" };
      act(() => result.current.reconnectAfterUpdate());
      await act(() => settle());
      await emit({ type: "connected", connection: connectionTo("session-2", rebooted) });

      let finishClose: () => void = () => undefined;
      closeSession.mockImplementationOnce(
        () =>
          new Promise<undefined>(resolve => {
            finishClose = () => resolve(undefined);
          }),
      );

      act(() => result.current.adopt(connectionTo("session-3", rebooted)));
      expect(() => result.current.sendableEvents).not.toThrow();

      await act(async () => {
        finishClose();
        await settle();
      });
      expect(result.current.device?.sessionId).toBe("session-3");
    });
  });
});
