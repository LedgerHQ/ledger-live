import { useCallback, useEffect, useRef, useState } from "react";
import type { DeviceManagementKit } from "@ledgerhq/device-management-kit";
import type { Subscription } from "rxjs";
import { createSessionEventsActor, type SessionEvent } from "./actors/session";
import { pendingEarlyCheckExit } from "./actors/toggleEarlyCheck";
import { stateValueToString } from "./host";
import type { DeviceOnboardingPorts } from "./ports";
import type { DeviceOnboardingInput, OnboardingEvent } from "./types";
import {
  useDeviceOnboardingActor,
  type OnboardingInspectionEvent,
} from "./useDeviceOnboardingActor";
import { isExitDeferredToHost } from "./exitStatus";
import { adoptRebootedSession } from "./adoptRebootedSession";
import type {
  DeviceOnboardingConnection,
  DeviceOnboardingConnectionEvent,
  DeviceOnboardingConnectRequest,
  DeviceOnboardingConnector,
  DeviceOnboardingLeave,
  DeviceOnboardingStatus,
  OnboardingDevice,
  OnboardingRun,
} from "./runTypes";

const reconnectFailed = "Unable to reconnect to the device";

export type UseDeviceOnboardingRunInput<TDevice extends OnboardingDevice = OnboardingDevice> = {
  dmk: DeviceManagementKit | null;
  connector: DeviceOnboardingConnector<TDevice>;
  createPorts: (connection: DeviceOnboardingConnection<TDevice>) => DeviceOnboardingPorts;
  /** Releases a connection rejected before it is opened. Each host owns the session it may disconnect. */
  releaseRejectedConnection: (connection: DeviceOnboardingConnection<TDevice>) => Promise<void>;
  leaveOnboarding: DeviceOnboardingLeave;
  /** What the host reads from its `deviceOnboarding` feature flag. */
  flags: Pick<DeviceOnboardingInput, "offerSync" | "connectUnseededDevice" | "connectSeededDevice">;
  /** The host shows the Ledger Sync offer itself: the run keeps its session open after that exit. */
  defersSyncOffer?: boolean;
  /** Watches every machine update from the actor's creation. The funnel passes none. */
  inspect?: (event: OnboardingInspectionEvent) => void;
};

type StoppableActor = { stop(): void };

/** Disconnecting drops the commands the device has not answered yet. */
async function closeAfterEarlyCheckExit(
  ports: Pick<DeviceOnboardingPorts, "closeSession" | "currentSessionId"> | null,
): Promise<void> {
  const exit = ports ? pendingEarlyCheckExit(ports.currentSessionId()) : undefined;
  if (exit) await exit;
  await ports?.closeSession();
}

async function releaseDeviceSession(
  dmk: DeviceManagementKit | null,
  ports: Pick<DeviceOnboardingPorts, "closeSession" | "currentSessionId"> | null,
): Promise<void> {
  const sessionId = ports?.currentSessionId() ?? null;
  await ports?.closeSession().catch(() => undefined);
  if (!dmk || !sessionId) return;
  await dmk.disconnect({ sessionId }).catch(() => undefined);
}

function statusWithActor(actor: { getSnapshot(): unknown } | null): DeviceOnboardingStatus {
  return actor ? "running" : "idle";
}

/** A retry belongs to the connection it came from: another target needs a new connection. */
function isSameTarget<TDevice extends OnboardingDevice>(
  first: DeviceOnboardingConnectRequest<TDevice>,
  second: DeviceOnboardingConnectRequest<TDevice>,
): boolean {
  return (
    first.pairedDeviceId === second.pairedDeviceId && first.expectedDevice === second.expectedDevice
  );
}

export function useDeviceOnboardingRun<TDevice extends OnboardingDevice>({
  dmk,
  connector,
  createPorts,
  releaseRejectedConnection,
  leaveOnboarding,
  flags,
  defersSyncOffer = false,
  inspect,
}: UseDeviceOnboardingRunInput<TDevice>): OnboardingRun<TDevice> {
  const [status, setStatus] = useState<DeviceOnboardingStatus>("idle");
  const [device, setDevice] = useState<OnboardingRun<TDevice>["device"]>(null);
  const [error, setError] = useState<string | null>(null);
  const [liveDevice, setLiveDevice] = useState<TDevice | null>(null);

  const { offerSync, connectUnseededDevice, connectSeededDevice } = flags;
  const connectorRef = useRef(connector);
  const createPortsRef = useRef(createPorts);
  const releaseRejectedRef = useRef(releaseRejectedConnection);
  const leaveOnboardingRef = useRef(leaveOnboarding);
  const sessionActorRef = useRef<StoppableActor | null>(null);
  const connectionRef = useRef<Subscription | null>(null);
  const retryRef = useRef<{
    retry: () => void;
    request: DeviceOnboardingConnectRequest<TDevice>;
  } | null>(null);
  const requestRef = useRef<DeviceOnboardingConnectRequest<TDevice>>({});
  const adoptGeneration = useRef(0);
  const onEventRef = useRef<(event: OnboardingEvent) => void>(() => undefined);
  const waitingAfterUpdateRef = useRef(false);
  const liveDeviceRef = useRef(liveDevice);
  const expectedDeviceRef = useRef<TDevice | null>(null);
  const acceptedIdentityRef = useRef<{ deviceId: string; deviceModelId: string } | null>(null);
  const releasedSessionRef = useRef<string | null>(null);
  const releaseRef = useRef<Promise<void>>(Promise.resolve());
  const connectRef = useRef<() => void>(() => undefined);
  const deferExitStatus = useRef(false);
  const defersSyncOfferRef = useRef(defersSyncOffer);

  const handleDone = useCallback(() => {
    connectionRef.current?.unsubscribe();
    connectionRef.current = null;
    if (deferExitStatus.current) return;
    sessionActorRef.current?.stop();
    sessionActorRef.current = null;
    setStatus("exited");
  }, []);

  const {
    state,
    context,
    snapshot,
    exit,
    sendableEvents,
    setSessionReady,
    actorRef,
    portsRef,
    send,
    sendToActor,
    startActor,
    discardActor,
    resetActor,
  } = useDeviceOnboardingActor({
    missingSessionMessage: "No onboarding session",
    inspect,
    onEvent: event => onEventRef.current(event),
    onDone: handleDone,
    leaveOnboarding: (reason, leavingContext) => {
      deferExitStatus.current = isExitDeferredToHost(reason, leavingContext, {
        defersSyncOffer: defersSyncOfferRef.current,
      });
      leaveOnboardingRef.current(reason, leavingContext);
    },
  });

  const dropLostTransport = useCallback(() => {
    setSessionReady(false);
    sessionActorRef.current?.stop();
    sessionActorRef.current = null;
    setDevice(null);
  }, [setSessionReady]);

  const handleEvent = useCallback(
    (event: OnboardingEvent) => {
      if (event.type === "TRANSPORT_LOST") dropLostTransport();
    },
    [dropLostTransport],
  );

  useEffect(() => {
    onEventRef.current = handleEvent;
  }, [handleEvent]);

  useEffect(() => {
    defersSyncOfferRef.current = defersSyncOffer;
  }, [defersSyncOffer]);

  const forwardSessionEvent = useCallback(
    (event: SessionEvent) => {
      sendToActor(event);
      if (event.type === "TRANSPORT_LOST") dropLostTransport();
    },
    [dropLostTransport, sendToActor],
  );

  const startSessionListener = useCallback(
    (connection: DeviceOnboardingConnection<TDevice>, sessionId: string) => {
      sessionActorRef.current?.stop();
      sessionActorRef.current = createSessionEventsActor(
        connection.dmk,
        sessionId,
        forwardSessionEvent,
      );
    },
    [forwardSessionEvent],
  );

  const adoptConnection = useCallback(
    async (connection: DeviceOnboardingConnection<TDevice>) => {
      const generation = ++adoptGeneration.current;
      const previousPorts = portsRef.current;
      if (previousPorts && previousPorts.currentSessionId() !== connection.sessionId) {
        setSessionReady(false);
        portsRef.current = null;
        await previousPorts.closeSession().catch(() => undefined);
      }
      // Only a reconnection after an update is checked against the device that rebooted.
      const expectation =
        actorRef.current && waitingAfterUpdateRef.current
          ? {
              expectedDevice: expectedDeviceRef.current,
              releasedSessionId: releasedSessionRef.current,
            }
          : undefined;
      let adoptedPorts: DeviceOnboardingPorts | null = null;
      try {
        const adopted = await adoptRebootedSession({
          connection,
          createPorts: createPortsRef.current,
          expectation,
          releaseRejected: releaseRejectedRef.current,
          isStale: () => generation !== adoptGeneration.current,
        });
        if (adopted.status === "stale") return;
        if (adopted.status === "rejected") {
          if (generation !== adoptGeneration.current) return;
          setError(reconnectFailed);
          setStatus(statusWithActor(actorRef.current));
          return;
        }
        if (generation !== adoptGeneration.current) {
          await adopted.ports.closeSession().catch(() => undefined);
          return;
        }

        const { ports, session } = adopted;
        adoptedPorts = ports;
        portsRef.current = ports;
        const incomingDevice = adopted.device;

        setDevice({
          name: connection.reportedName ?? String(session.deviceModelId),
          modelId: String(session.deviceModelId),
          sessionId: ports.currentSessionId(),
          wired: incomingDevice.wired,
        });
        setLiveDevice(incomingDevice);
        setError(null);

        if (actorRef.current && waitingAfterUpdateRef.current) {
          send({ type: "SESSION_READY" });
          const stillWaiting =
            stateValueToString(actorRef.current.getSnapshot().value) ===
            "awaitingSessionAfterFirmwareUpdate";
          if (stillWaiting) {
            setError(reconnectFailed);
            setStatus(statusWithActor(actorRef.current));
            return;
          }
          waitingAfterUpdateRef.current = false;
          expectedDeviceRef.current = null;
          acceptedIdentityRef.current = {
            deviceId: incomingDevice.deviceId,
            deviceModelId: String(session.deviceModelId),
          };
          startSessionListener(connection, ports.currentSessionId());
          setSessionReady(true);
          setStatus("running");
          return;
        }

        if (actorRef.current) {
          const accepted = acceptedIdentityRef.current;
          const sameLedger =
            accepted !== null &&
            accepted.deviceId === incomingDevice.deviceId &&
            accepted.deviceModelId === String(session.deviceModelId);
          if (sameLedger) {
            // The machine takes the new session first: a locked device reports LOCKED as soon as
            // it is watched, and unlock polling must start on this session, not the lost one.
            send({ type: "SESSION_CHANGED" });
            startSessionListener(connection, ports.currentSessionId());
            setSessionReady(true);
            setStatus("running");
            return;
          }
          sessionActorRef.current?.stop();
          sessionActorRef.current = null;
          discardActor();
        }

        acceptedIdentityRef.current = {
          deviceId: incomingDevice.deviceId,
          deviceModelId: String(session.deviceModelId),
        };
        startActor(
          {
            dmk: connection.dmk,
            deviceId: incomingDevice.deviceId,
            deviceModelId: session.deviceModelId,
            offerSync,
            connectUnseededDevice,
            connectSeededDevice,
          },
          {
            beforeStart: () => startSessionListener(connection, ports.currentSessionId()),
          },
        );
        setStatus("running");
      } catch {
        await adoptedPorts?.closeSession().catch(() => undefined);
        if (generation !== adoptGeneration.current) return;

        setError("Unable to start device onboarding");
        setStatus(statusWithActor(actorRef.current));
      }
    },
    [
      actorRef,
      connectUnseededDevice,
      connectSeededDevice,
      discardActor,
      offerSync,
      portsRef,
      send,
      setSessionReady,
      startActor,
      startSessionListener,
    ],
  );

  const handleConnectionEvent = useCallback(
    (event: DeviceOnboardingConnectionEvent<TDevice>) => {
      if (event.type === "connected") {
        void adoptConnection(event.connection);
        return;
      }
      setError(event.reason);
      retryRef.current = event.retry ? { retry: event.retry, request: requestRef.current } : null;
      setStatus(statusWithActor(actorRef.current));
    },
    [actorRef, adoptConnection],
  );

  const connect = useCallback(
    (pairedDeviceId?: string) => {
      if (!dmk) {
        setError("Device Management Kit is unavailable");
        return;
      }

      setError(null);
      setStatus("connecting");

      const request: DeviceOnboardingConnectRequest<TDevice> = {
        pairedDeviceId,
        ...(waitingAfterUpdateRef.current ? { expectedDevice: expectedDeviceRef.current } : {}),
      };

      const pending = retryRef.current;
      retryRef.current = null;
      if (pending && isSameTarget(pending.request, request)) {
        pending.retry();
        return;
      }

      requestRef.current = request;
      connectionRef.current?.unsubscribe();
      connectionRef.current = connectorRef.current.connect(request).subscribe({
        next: handleConnectionEvent,
        error: () => {
          setError("Unable to connect to the device");
          setStatus(statusWithActor(actorRef.current));
        },
      });
    },
    [actorRef, dmk, handleConnectionEvent],
  );

  const adopt = useCallback(
    (connection: DeviceOnboardingConnection<TDevice>) => {
      void adoptConnection(connection);
    },
    [adoptConnection],
  );

  const discard = useCallback(() => {
    adoptGeneration.current += 1;
    connectionRef.current?.unsubscribe();
    connectionRef.current = null;
    sessionActorRef.current?.stop();
    sessionActorRef.current = null;
    const ports = portsRef.current;
    portsRef.current = null;
    discardActor();
    void closeAfterEarlyCheckExit(ports).catch(() => undefined);
    retryRef.current = null;
    waitingAfterUpdateRef.current = false;
    expectedDeviceRef.current = null;
    acceptedIdentityRef.current = null;
    setStatus("idle");
    setDevice(null);
    setLiveDevice(null);
    setError(null);
  }, [discardActor, portsRef]);

  const reset = useCallback(() => {
    adoptGeneration.current += 1;
    connectionRef.current?.unsubscribe();
    connectionRef.current = null;
    sessionActorRef.current?.stop();
    sessionActorRef.current = null;
    const ports = portsRef.current;
    setSessionReady(false);
    portsRef.current = null;
    void resetActor()
      .then(() => closeAfterEarlyCheckExit(ports))
      .catch(() => undefined);
    retryRef.current = null;
    waitingAfterUpdateRef.current = false;
    expectedDeviceRef.current = null;
    acceptedIdentityRef.current = null;
    setStatus("idle");
    setDevice(null);
    setLiveDevice(null);
    setError(null);
  }, [portsRef, resetActor, setSessionReady]);

  const reconnectAfterUpdate = useCallback(
    (result?: { updated?: boolean }) => {
      const actor = actorRef.current;
      if (!actor?.getSnapshot().can({ type: "FIRMWARE_UPDATE_RECONNECT_REQUIRED" })) return;
      adoptGeneration.current += 1;
      connectionRef.current?.unsubscribe();
      connectionRef.current = null;
      waitingAfterUpdateRef.current = true;
      expectedDeviceRef.current = liveDeviceRef.current;
      retryRef.current = null;
      releasedSessionRef.current = portsRef.current?.currentSessionId() ?? null;
      dropLostTransport();
      send({ type: "FIRMWARE_UPDATE_RECONNECT_REQUIRED", ...result });
      const ports = portsRef.current;
      portsRef.current = null;
      const generation = adoptGeneration.current;
      releaseRef.current = releaseDeviceSession(dmk, ports).then(() => {
        if (generation !== adoptGeneration.current || !waitingAfterUpdateRef.current) return;
        connectRef.current();
      });
    },
    [actorRef, dmk, dropLostTransport, portsRef, send],
  );

  const abortFirmwareReconnect = useCallback(() => {
    adoptGeneration.current += 1;
    waitingAfterUpdateRef.current = false;
    expectedDeviceRef.current = null;
    connectionRef.current?.unsubscribe();
    connectionRef.current = null;
    sessionActorRef.current?.stop();
    sessionActorRef.current = null;
    const actor = actorRef.current;
    if (
      actor &&
      stateValueToString(actor.getSnapshot().value) === "awaitingSessionAfterFirmwareUpdate"
    ) {
      send({ type: "QUIT" });
    }
    discardActor();
    actor?.stop();
    const ports = portsRef.current;
    portsRef.current = null;
    void releaseDeviceSession(dmk, ports);
    retryRef.current = null;
    setStatus("idle");
    setDevice(null);
    setLiveDevice(null);
    setError(null);
  }, [actorRef, discardActor, dmk, portsRef, send]);

  useEffect(() => {
    connectorRef.current = connector;
    createPortsRef.current = createPorts;
    releaseRejectedRef.current = releaseRejectedConnection;
    leaveOnboardingRef.current = leaveOnboarding;
    liveDeviceRef.current = liveDevice;
    connectRef.current = connect;
  }, [connect, connector, createPorts, leaveOnboarding, liveDevice, releaseRejectedConnection]);

  useEffect(
    () => () => {
      adoptGeneration.current += 1;
      connectionRef.current?.unsubscribe();
      sessionActorRef.current?.stop();
      const ports = portsRef.current;
      portsRef.current = null;
      void resetActor()
        .then(() => closeAfterEarlyCheckExit(ports))
        .catch(() => undefined);
    },
    [portsRef, resetActor],
  );

  return {
    status,
    device,
    liveDevice,
    state: state === "deviceBusyFailurePending" ? "deviceBusy" : state,
    context,
    snapshot,
    exit,
    sendableEvents,
    error,
    connect,
    adopt,
    discard,
    send,
    reset,
    reconnectAfterUpdate,
    abortFirmwareReconnect,
    actorRef,
    portsRef,
  };
}
