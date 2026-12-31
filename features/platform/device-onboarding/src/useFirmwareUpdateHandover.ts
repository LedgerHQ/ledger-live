import { useCallback, useEffect, useRef } from "react";
import { isFirmwareUpdateDelegated } from "./postSetupFirmware";
import type { HostOnboardingEvent } from "./host";
import type { FirmwareUpdateFlowCloseReason } from "./types";

/** What the host knows about the latest firmware, whatever hook it reads it from. */
export type LatestFirmware<TUpdate> =
  | { readonly status: "pending" }
  | { readonly status: "unavailable" }
  | { readonly status: "unlockDismissed" }
  | { readonly status: "available"; readonly update: TUpdate };

export type FirmwareUpdateFlowHandlers = {
  /** The user left the update flow. `leave` runs first, only when this return counts. */
  onLeaveUpdateFlow: (result: { updated: boolean }, leave?: () => void) => void;
  /** The screen that opened the update flow got the focus back, with no result. */
  onRefocus: () => void;
};

export type UseFirmwareUpdateHandoverInput<TUpdate> = {
  machineState: string | null;
  currentSessionId: string | null;
  /** The host has the device the update is for. */
  hasDevice: boolean;
  latestFirmware: LatestFirmware<TUpdate>;
  openFirmwareUpdate: (update: TUpdate, handlers: FirmwareUpdateFlowHandlers) => void;
  send: (event: HostOnboardingEvent) => void;
  onReconnectRequired: (result: { updated?: boolean }) => void;
};

export function useFirmwareUpdateHandover<TUpdate>({
  machineState,
  currentSessionId,
  hasDevice,
  latestFirmware,
  openFirmwareUpdate,
  send,
  onReconnectRequired,
}: UseFirmwareUpdateHandoverInput<TUpdate>) {
  const delegated = isFirmwareUpdateDelegated(machineState);
  const openedRef = useRef(false);
  const awaitingReturnRef = useRef(false);
  const closedRef = useRef(false);
  const freshResultRef = useRef(false);
  const delegatedRef = useRef(false);
  const wasDelegatedRef = useRef(false);
  const onReconnectRequiredRef = useRef(onReconnectRequired);
  const currentSessionIdRef = useRef(currentSessionId);

  useEffect(() => {
    if (delegated && !wasDelegatedRef.current) closedRef.current = false;
    wasDelegatedRef.current = delegated;
    delegatedRef.current = delegated;
  }, [delegated]);

  const closeHandoverOnce = useCallback(
    (reason: FirmwareUpdateFlowCloseReason) => {
      if (closedRef.current) return;
      closedRef.current = true;
      awaitingReturnRef.current = false;
      send({ type: "FIRMWARE_UPDATE_FLOW_CLOSED", reason });
    },
    [send],
  );

  const close = useCallback(
    () => closeHandoverOnce(openedRef.current ? "userClosed" : "neverOpened"),
    [closeHandoverOnce],
  );

  const returnFromUpdate = useCallback(
    (rebooted: boolean, updated?: boolean) => {
      if (closedRef.current) return;
      if (!rebooted) {
        closeHandoverOnce("userClosed");
        return;
      }
      closedRef.current = true;
      awaitingReturnRef.current = false;
      onReconnectRequiredRef.current(updated === undefined ? {} : { updated });
    },
    [closeHandoverOnce],
  );

  const onLeaveUpdateFlow = useCallback<FirmwareUpdateFlowHandlers["onLeaveUpdateFlow"]>(
    ({ updated }, leave) => {
      if (closedRef.current) return;
      awaitingReturnRef.current = false;
      leave?.();
      returnFromUpdate(updated || currentSessionIdRef.current === null, updated);
    },
    [returnFromUpdate],
  );

  const onRefocus = useCallback(() => {
    if (!awaitingReturnRef.current) return;
    returnFromUpdate(currentSessionIdRef.current === null, false);
  }, [returnFromUpdate]);

  useEffect(() => {
    onReconnectRequiredRef.current = onReconnectRequired;
  }, [onReconnectRequired]);

  useEffect(() => {
    currentSessionIdRef.current = currentSessionId;
  }, [currentSessionId]);

  useEffect(() => {
    if (!delegated) {
      freshResultRef.current = false;
      openedRef.current = false;
      awaitingReturnRef.current = false;
      return;
    }

    if (!delegatedRef.current || closedRef.current) return;

    if (latestFirmware.status === "pending") {
      freshResultRef.current = true;
      return;
    }

    if (!freshResultRef.current || !hasDevice || openedRef.current) return;

    if (latestFirmware.status === "available") {
      openedRef.current = true;
      awaitingReturnRef.current = true;
      openFirmwareUpdate(latestFirmware.update, { onLeaveUpdateFlow, onRefocus });
      return;
    }

    if (currentSessionIdRef.current === null) returnFromUpdate(true);
    else
      closeHandoverOnce(
        latestFirmware.status === "unlockDismissed" ? "unlockDismissed" : "neverOpened",
      );
  }, [
    closeHandoverOnce,
    returnFromUpdate,
    delegated,
    latestFirmware,
    openFirmwareUpdate,
    hasDevice,
    onLeaveUpdateFlow,
    onRefocus,
  ]);

  return { close };
}
