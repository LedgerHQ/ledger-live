import { useCallback, useEffect, useRef, useState } from "react";
import { isFirmwareUpdateDelegated } from "@features/platform-device-onboarding";
import { toGenuineError } from "../logic/checksPhase";
import { awaitingSessionAfterFirmwareUpdateState } from "../logic/sessionStates";

export type FunnelQuitCoreInput = Readonly<{
  state: string | null;
  genuineFailureKind: string | null;
  confirmsQuit: boolean;
  send: (event: { type: "QUIT" | "RETRY" }) => boolean;
  leaveFirmwareReconnect: () => void;
  closeFirmwareHandover?: () => void;
  onLeaveFinished: () => void;
  onFallbackLeave: () => void;
}>;

export type FunnelQuitCore = Readonly<{
  quitConfirmationOpen: boolean;
  requestQuit: () => void;
  continueSetup: () => void;
  leaveWithoutSaving: () => void;
  quitMachine: () => void;
}>;

export function useFunnelQuitCore({
  state,
  genuineFailureKind,
  confirmsQuit,
  send,
  leaveFirmwareReconnect,
  closeFirmwareHandover,
  onLeaveFinished,
  onFallbackLeave,
}: FunnelQuitCoreInput): FunnelQuitCore {
  const [quitConfirmationOpen, setQuitConfirmationOpen] = useState(false);
  const quitSentRef = useRef(false);
  const lastStateRef = useRef(state);

  useEffect(() => {
    if (lastStateRef.current !== state) {
      lastStateRef.current = state;
      quitSentRef.current = false;
    }
  }, [state]);

  if (!confirmsQuit && quitConfirmationOpen) {
    setQuitConfirmationOpen(false);
  }

  const requestQuit = useCallback(() => {
    quitSentRef.current = false;
    setQuitConfirmationOpen(true);
  }, []);

  const continueSetup = useCallback(() => {
    setQuitConfirmationOpen(false);
    if (
      state === "checks.genuineFailed" &&
      toGenuineError(genuineFailureKind)?.kind === "network"
    ) {
      send({ type: "RETRY" });
    }
  }, [genuineFailureKind, send, state]);

  const leaveWithoutSaving = useCallback(() => {
    if (quitSentRef.current) return;
    quitSentRef.current = true;
    setQuitConfirmationOpen(false);

    if (state === "done") {
      onLeaveFinished();
      return;
    }

    if (state === null) {
      onFallbackLeave();
      return;
    }

    if (state === awaitingSessionAfterFirmwareUpdateState) {
      leaveFirmwareReconnect();
      return;
    }

    if (isFirmwareUpdateDelegated(state)) {
      closeFirmwareHandover?.();
    }

    if (!send({ type: "QUIT" })) {
      onFallbackLeave();
    }
  }, [
    closeFirmwareHandover,
    leaveFirmwareReconnect,
    onFallbackLeave,
    onLeaveFinished,
    send,
    state,
  ]);

  const quitMachine = useCallback(() => {
    if (quitSentRef.current) return;
    quitSentRef.current = true;

    if (state === "done") {
      onLeaveFinished();
      return;
    }

    if (state === null) {
      onFallbackLeave();
      return;
    }

    if (!send({ type: "QUIT" })) {
      onFallbackLeave();
    }
  }, [onFallbackLeave, onLeaveFinished, send, state]);

  return {
    quitConfirmationOpen,
    requestQuit,
    continueSetup,
    leaveWithoutSaving,
    quitMachine,
  };
}
