import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Subscription } from "rxjs";
import { useGetLatestAvailableFirmware } from "@ledgerhq/live-common/deviceSDK/hooks/useGetLatestAvailableFirmware";
import type { Device } from "@ledgerhq/live-common/hw/actions/types";
import {
  isFirmwareUpdateDelegated,
  isRebootedDevice,
  useFirmwareUpdateHandover,
  type DeviceOnboardingConnector,
  type FirmwareUpdateFlowHandlers,
  type HostOnboardingEvent,
  type LatestFirmware,
} from "@features/platform-device-onboarding";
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
      const attempt = new Subscription();
      reconnectSubsRef.current.add(attempt);
      const dropFailedAttempt = () => {
        attemptPendingRef.current = false;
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
            // A connected attempt keeps its connection alive until the flow is reset.
            attemptPendingRef.current = false;
            const { device: reconnected } = event.connection;
            // Only the device that rebooted is the one the update flow continues with.
            if (isRebootedDevice(expectedDevice, reconnected)) setRestoredDevice(reconnected);
          },
          error: dropFailedAttempt,
          complete: () => {
            attemptPendingRef.current = false;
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
    reconnectSubsRef.current.forEach(subscription => subscription.unsubscribe());
    reconnectSubsRef.current.clear();
    attemptPendingRef.current = false;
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
