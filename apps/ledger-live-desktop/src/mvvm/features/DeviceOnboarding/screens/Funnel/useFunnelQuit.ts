import { useCallback, useRef, useState } from "react";
import { useTranslation } from "@shared/i18n";
import { isFirmwareUpdateDelegated } from "@features/platform-device-onboarding";
import {
  lastSavedStepName,
  leaveRules,
  quitConfirmationWhileUnlocked,
  setupQuit,
  type QuitConfirmationModel,
} from "@features/flow-device-onboarding";
import type { DeviceOnboardingFlowHostRun } from "../../components/DeviceOnboardingFlowHost/types";

type Input = Readonly<{
  run: DeviceOnboardingFlowHostRun;
  applyExits: boolean;
  holdingLockedScreen: boolean;
  closeFirmwareHandover?: () => void;
  /** Leaves the app when a finished run exits to it (`applyExits`). */
  onExitToApp?: () => void;
  onDismissFunnel?: () => void;
  onFallbackClose: () => void;
}>;

export type FunnelQuit = Readonly<{
  onQuit: () => void;
  quitConfirmation: QuitConfirmationModel | null;
  /** Whether the user asked to quit, even while the device lock hides the dialog. */
  quitRequested: boolean;
}>;

export function useFunnelQuit({
  run,
  applyExits,
  holdingLockedScreen,
  closeFirmwareHandover,
  onExitToApp,
  onDismissFunnel,
  onFallbackClose,
}: Input): FunnelQuit {
  const { t } = useTranslation();
  const [quitConfirmationOpen, setQuitConfirmationOpen] = useState(false);
  const [lastStepName, setLastStepName] = useState<string | null>(null);
  const quitSentRef = useRef(false);

  const { confirmsQuit } = leaveRules(run.context, run.snapshot?.context);
  if (!confirmsQuit && quitConfirmationOpen) {
    setQuitConfirmationOpen(false);
  }

  const isSeeded = run.context?.onboardedOnEntry === true;
  const checksStepName = t("deviceOnboarding.quitConfirmation.steps.checks");
  const savedStepName = isSeeded
    ? checksStepName
    : lastSavedStepName(run.state, run.context?.currentSetupStep, t);
  // A dropped device leaves no step behind (awaitingSession has no setup step), so keep the last one.
  const hasSavedStep =
    isSeeded || run.context?.currentSetupStep != null || run.state?.startsWith("checks.") === true;
  if (hasSavedStep && savedStepName !== lastStepName) {
    setLastStepName(savedStepName);
  }
  const stepName = hasSavedStep || lastStepName === null ? savedStepName : lastStepName;

  const requestQuit = useCallback(() => {
    quitSentRef.current = false;
    setQuitConfirmationOpen(true);
  }, []);

  const continueSetup = useCallback(() => {
    setQuitConfirmationOpen(false);
  }, []);

  const leaveWithoutSaving = useCallback(() => {
    if (quitSentRef.current) return;
    quitSentRef.current = true;
    setQuitConfirmationOpen(false);

    if (run.state === "done") {
      if (applyExits) (onExitToApp ?? onFallbackClose)();
      else (onDismissFunnel ?? onFallbackClose)();
      return;
    }

    if (isFirmwareUpdateDelegated(run.state)) {
      closeFirmwareHandover?.();
    }
    run.send({ type: "QUIT" });
  }, [applyExits, closeFirmwareHandover, onDismissFunnel, onExitToApp, onFallbackClose, run]);

  const leaveFirmwareReconnect = useCallback(() => {
    if (run.abortFirmwareReconnect) {
      run.abortFirmwareReconnect();
      return;
    }
    onFallbackClose();
  }, [onFallbackClose, run]);

  const closeHandover = useCallback(() => {
    closeFirmwareHandover?.();
  }, [closeFirmwareHandover]);

  const quitMachine = useCallback(() => {
    if (run.state === "done") {
      if (applyExits) (onExitToApp ?? onFallbackClose)();
      else (onDismissFunnel ?? onFallbackClose)();
      return;
    }
    if (run.state === null || (run.status !== "running" && run.state !== "awaitingSession")) {
      onFallbackClose();
      return;
    }
    run.send({ type: "QUIT" });
  }, [applyExits, onDismissFunnel, onExitToApp, onFallbackClose, run]);

  const onQuit = setupQuit({
    confirmsQuit,
    liveState: run.state,
    state: run.state,
    requestQuit,
    leaveFirmwareReconnect,
    closeFirmwareHandover: closeHandover,
    quitMachine,
  });

  const quitConfirmation = quitConfirmationWhileUnlocked(
    confirmsQuit,
    quitConfirmationOpen,
    holdingLockedScreen,
    stepName,
    continueSetup,
    leaveWithoutSaving,
  );

  return {
    onQuit,
    quitConfirmation,
    quitRequested: quitConfirmationOpen,
  };
}
