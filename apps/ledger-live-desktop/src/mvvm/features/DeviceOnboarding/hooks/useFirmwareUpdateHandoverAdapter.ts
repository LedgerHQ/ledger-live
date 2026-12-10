import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Subscription } from "rxjs";
import { useGetLatestAvailableFirmware } from "@ledgerhq/live-common/deviceSDK/hooks/useGetLatestAvailableFirmware";
import type { Device } from "@ledgerhq/live-common/hw/actions/types";
import {
  adoptRebootedSession,
  isFirmwareUpdateDelegated,
  useFirmwareUpdateHandover,
  type DeviceOnboardingConnector,
  type DeviceOnboardingPorts,
  type FirmwareUpdateFlowHandlers,
  type HostOnboardingEvent,
  type LatestFirmware,
} from "@features/platform-device-onboarding";
import { createDeviceOnboardingPorts, releaseUnopenedConnection } from "../utils/ports";
import {
  useFirmwareUpdateWithAppsRestore,
  type FirmwareUpdateWithAppsRestore,
} from "./useFirmwareUpdateWithAppsRestore";

type UseFirmwareUpdateHandoverInput = {
  device: Device | null;
  /** Opens the reconnections of the apps restore, which the run does not own. */
  connector: DeviceOnboardingConnector<Device>;
  machineState: string | null;
  currentSessionId: string | null;
  send: (event: HostOnboardingEvent) => void;
  onReconnectRequired: (result: { updated?: boolean }) => void;
};

type FirmwareAvailable = ReturnType<typeof useGetLatestAvailableFirmware>["state"];

type DesktopFirmwareUpdate = {
  deviceInfo: NonNullable<FirmwareAvailable["deviceInfo"]>;
  firmwareUpdateContext: NonNullable<FirmwareAvailable["firmwareUpdateContext"]>;
};

export type FirmwareUpdateHandoverAdapter = Readonly<{
  close: () => void;
  updateFlow: FirmwareUpdateWithAppsRestore;
}>;

function toLatestFirmware(
  status: FirmwareAvailable["status"],
  deviceInfo: FirmwareAvailable["deviceInfo"],
  firmwareUpdateContext: FirmwareAvailable["firmwareUpdateContext"],
): LatestFirmware<DesktopFirmwareUpdate> {
  if (status === "available-firmware" && deviceInfo && firmwareUpdateContext) {
    return { status: "available", update: { deviceInfo, firmwareUpdateContext } };
  }
  if (status === "error" || status === "no-available-firmware") return { status: "unavailable" };
  return { status: "pending" };
}

/**
 * Hands the OS update to the apps restore flow, which lists the apps, runs the update, and restores
 * the apps. The run is told when it is done, and a replacement session resumes the run.
 */
export function useFirmwareUpdateHandoverAdapter({
  device,
  connector,
  machineState,
  currentSessionId,
  send,
  onReconnectRequired,
}: UseFirmwareUpdateHandoverInput): FirmwareUpdateHandoverAdapter {
  const delegated = isFirmwareUpdateDelegated(machineState);
  const [drawerOpened, setDrawerOpened] = useState(false);
  const [trackedDelegated, setTrackedDelegated] = useState(delegated);
  const [restoredDevice, setRestoredDevice] = useState<Device | null>(null);
  // Reconnections of the apps restore. Each is kept until the flow is reset: one may be connected.
  const reconnectSubsRef = useRef(new Set<Subscription>());
  const attemptPendingRef = useRef(false);
  // The session the restore runs on. It is closed with the flow: see `stopReconnects`.
  const restoredPortsRef = useRef<DeviceOnboardingPorts | null>(null);
  // Bumped when the flow stops, so an adoption still opening a session closes it on settling.
  const adoptGenerationRef = useRef(0);

  if (delegated !== trackedDelegated) {
    setTrackedDelegated(delegated);
    setDrawerOpened(false);
    if (!delegated) setRestoredDevice(null);
  }

  const {
    state: { deviceInfo, firmwareUpdateContext, status },
  } = useGetLatestAvailableFirmware({
    deviceId: device?.deviceId ?? "",
    deviceName: device?.deviceName ?? null,
    isHookEnabled: delegated && device !== null && !drawerOpened,
  });
  const latestFirmware = useMemo(
    () => toLatestFirmware(status, deviceInfo, firmwareUpdateContext),
    [deviceInfo, firmwareUpdateContext, status],
  );

  const reconnect = useCallback(
    (expectedDevice: Device) => {
      if (attemptPendingRef.current) return;
      attemptPendingRef.current = true;
      // Declared before subscribing, so an event emitted synchronously can still drop the attempt.
      const generation = adoptGenerationRef.current;
      let adopting = false;
      const attempt = new Subscription();
      reconnectSubsRef.current.add(attempt);
      const dropFailedAttempt = () => {
        if (generation === adoptGenerationRef.current) attemptPendingRef.current = false;
        attempt.unsubscribe();
        reconnectSubsRef.current.delete(attempt);
      };
      attempt.add(
        connector.connect({ expectedDevice }).subscribe({
          next: event => {
            if (event.type !== "connected") {
              dropFailedAttempt();
              return;
            }
            // The attempt stays pending until its session is adopted: no second adoption overlaps it.
            adopting = true;
            adoptRebootedSession({
              connection: event.connection,
              createPorts: createDeviceOnboardingPorts,
              expectation: { expectedDevice, releasedSessionId: null },
              releaseRejected: releaseUnopenedConnection,
              isStale: () => generation !== adoptGenerationRef.current,
            }).then(adopted => {
              if (adopted.status === "stale") return;
              if (adopted.status === "rejected") {
                dropFailedAttempt();
                return;
              }
              attemptPendingRef.current = false;
              // A connection that replaces the restored session closes the previous one.
              const previous = restoredPortsRef.current;
              restoredPortsRef.current = adopted.ports;
              if (previous && previous.currentSessionId() !== adopted.ports.currentSessionId()) {
                void previous.closeSession().catch(() => undefined);
              }
              setRestoredDevice(adopted.device);
            }, dropFailedAttempt);
          },
          error: dropFailedAttempt,
          complete: () => {
            if (!adopting && generation === adoptGenerationRef.current) {
              attemptPendingRef.current = false;
            }
          },
        }),
      );
    },
    [connector],
  );

  const updateFlow = useFirmwareUpdateWithAppsRestore({
    device: restoredDevice ?? device,
    connect: reconnect,
  });
  const { reset: resetUpdateFlow, openFirmwareUpdate: openUpdate } = updateFlow;

  const stopReconnects = useCallback(() => {
    adoptGenerationRef.current += 1;
    reconnectSubsRef.current.forEach(subscription => subscription.unsubscribe());
    reconnectSubsRef.current.clear();
    attemptPendingRef.current = false;
    const ports = restoredPortsRef.current;
    restoredPortsRef.current = null;
    void ports?.closeSession().catch(() => undefined);
  }, []);

  const openFirmwareUpdate = useCallback(
    (update: DesktopFirmwareUpdate, handlers: FirmwareUpdateFlowHandlers) => {
      setDrawerOpened(true);
      openUpdate(
        { deviceInfo: update.deviceInfo, firmwareUpdateContext: update.firmwareUpdateContext },
        ({ updated }) => handlers.onLeaveUpdateFlow({ updated }),
      );
    },
    [openUpdate],
  );

  useEffect(() => {
    if (delegated) return;
    resetUpdateFlow();
    stopReconnects();
  }, [delegated, resetUpdateFlow, stopReconnects]);

  useEffect(() => stopReconnects, [stopReconnects]);

  const handover = useFirmwareUpdateHandover({
    machineState,
    currentSessionId,
    hasDevice: device !== null,
    latestFirmware,
    openFirmwareUpdate,
    send,
    onReconnectRequired,
  });

  return { close: handover.close, updateFlow };
}
