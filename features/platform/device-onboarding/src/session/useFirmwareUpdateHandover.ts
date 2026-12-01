import { useCallback, useEffect, useRef, useState } from "react";
import { isFirmwareUpdateDelegated } from "../postSetupFirmware";
import type { HostOnboardingEvent } from "../host";

/** What the host knows about the latest firmware, whatever hook it reads it from. */
export type LatestFirmware<TUpdate> =
  | { readonly status: "pending" }
  | { readonly status: "incomplete" }
  | { readonly status: "unavailable" }
  | { readonly status: "available"; readonly update: TUpdate };

export type FirmwareUpdateReturn = {
  /** The user left the update flow. `leave` runs first, only when this return counts. */
  returned: (result: { updated: boolean }, leave?: () => void) => void;
  /** The screen that opened the update flow got the focus back, with no result. */
  refocused: () => void;
};

export type UseFirmwareUpdateHandoverInput<TUpdate> = {
  machineState: string | null;
  currentSessionId: string | null;
  /** The host has the device the update is for. */
  ready: boolean;
  latestFirmware: LatestFirmware<TUpdate>;
  openFirmwareUpdate: (update: TUpdate, handlers: FirmwareUpdateReturn) => void;
  send: (event: HostOnboardingEvent) => void;
  onReconnectRequired: () => void;
};

export function useFirmwareUpdateHandover<TUpdate>({
  machineState,
  currentSessionId,
  ready,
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
  const [returnsWithoutUpdate, setReturnsWithoutUpdate] = useState(0);

  useEffect(() => {
    if (delegated && !wasDelegatedRef.current) closedRef.current = false;
    wasDelegatedRef.current = delegated;
    delegatedRef.current = delegated;
  }, [delegated]);

  const closeHandoverOnce = useCallback(() => {
    if (closedRef.current) return;
    closedRef.current = true;
    awaitingReturnRef.current = false;
    send({ type: "FIRMWARE_UPDATE_FLOW_CLOSED" });
  }, [send]);

  const returnFromUpdate = useCallback(
    (rebooted: boolean, updated: boolean) => {
      if (closedRef.current) return;
      if (!updated) setReturnsWithoutUpdate(count => count + 1);
      if (!rebooted) {
        closeHandoverOnce();
        return;
      }
      closedRef.current = true;
      awaitingReturnRef.current = false;
      onReconnectRequiredRef.current();
    },
    [closeHandoverOnce],
  );

  const returned = useCallback<FirmwareUpdateReturn["returned"]>(
    ({ updated }, leave) => {
      if (closedRef.current) return;
      awaitingReturnRef.current = false;
      leave?.();
      returnFromUpdate(updated || currentSessionIdRef.current === null, updated);
    },
    [returnFromUpdate],
  );

  const refocused = useCallback(() => {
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

    if (!freshResultRef.current || !ready || openedRef.current) return;

    if (latestFirmware.status === "available") {
      openedRef.current = true;
      awaitingReturnRef.current = true;
      openFirmwareUpdate(latestFirmware.update, { returned, refocused });
      return;
    }

    if (latestFirmware.status === "unavailable") closeHandoverOnce();
  }, [
    closeHandoverOnce,
    delegated,
    latestFirmware,
    openFirmwareUpdate,
    ready,
    refocused,
    returned,
  ]);

  return { close: closeHandoverOnce, returnsWithoutUpdate };
}
