import { useCallback, useState } from "react";
import { useTranslation } from "@shared/i18n";
import {
  lastSavedStepName,
  leaveRules,
  quitConfirmationWhileUnlocked,
  setupQuit,
  useFunnelQuitCore,
  type QuitConfirmationModel,
} from "@features/flow-device-onboarding";
import type { DeviceOnboardingFlowHostRun } from "../../components/DeviceOnboardingFlowHost/types";

type Input = Readonly<{
  run: DeviceOnboardingFlowHostRun;
  resumingSetupChecks?: boolean;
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
  retryGenuineCheckOnContinue: boolean;
  /** Whether the user asked to quit, even while the device lock hides the dialog. */
  quitRequested: boolean;
}>;

export function useFunnelQuit({
  run,
  resumingSetupChecks = false,
  applyExits,
  holdingLockedScreen,
  closeFirmwareHandover,
  onExitToApp,
  onDismissFunnel,
  onFallbackClose,
}: Input): FunnelQuit {
  const { t } = useTranslation();
  const [lastStepName, setLastStepName] = useState<string | null>(null);

  const { confirmsQuit } = leaveRules(run.context, run.snapshot?.context);

  const isSeeded = run.context?.onboardedOnEntry === true;
  const checksStepName = t("deviceOnboarding.quitConfirmation.steps.checks");
  const savedStepName =
    isSeeded || resumingSetupChecks
      ? checksStepName
      : lastSavedStepName(run.state, run.context?.currentSetupStep, t);
  // A dropped device leaves no step behind (awaitingSession has no setup step), so keep the last one.
  const hasSavedStep =
    isSeeded ||
    resumingSetupChecks ||
    run.context?.currentSetupStep != null ||
    run.state?.startsWith("checks.") === true;
  if (hasSavedStep && savedStepName !== lastStepName) {
    setLastStepName(savedStepName);
  }
  const stepName = hasSavedStep || lastStepName === null ? savedStepName : lastStepName;

  const onLeaveFinished = useCallback(() => {
    if (applyExits) (onExitToApp ?? onFallbackClose)();
    else (onDismissFunnel ?? onFallbackClose)();
  }, [applyExits, onDismissFunnel, onExitToApp, onFallbackClose]);

  const leaveFirmwareReconnect = useCallback(() => {
    if (run.abortFirmwareReconnect) {
      run.abortFirmwareReconnect();
      return;
    }
    onFallbackClose();
  }, [onFallbackClose, run]);

  const { quitConfirmationOpen, requestQuit, continueSetup, leaveWithoutSaving, quitMachine } =
    useFunnelQuitCore({
      state: run.state,
      genuineFailureKind: run.context?.genuineFailureKind ?? null,
      confirmsQuit,
      send: run.send,
      leaveFirmwareReconnect,
      closeFirmwareHandover,
      onLeaveFinished,
      onFallbackLeave: onFallbackClose,
    });

  const closeHandover = useCallback(() => {
    closeFirmwareHandover?.();
  }, [closeFirmwareHandover]);

  const retryGenuineCheckOnContinue =
    quitConfirmationOpen &&
    run.state === "checks.checksIdle" &&
    run.context?.onboardedOnEntry === false &&
    run.context.checksPaused === true &&
    run.context.genuineFailureKind === "GENUINE_CHECK_REFUSED";

  const onContinueSetup = useCallback(() => {
    continueSetup();
    if (retryGenuineCheckOnContinue) run.send({ type: "RETRY" });
  }, [continueSetup, retryGenuineCheckOnContinue, run]);

  const onQuit = setupQuit({
    confirmsQuit,
    resumingSetupChecks,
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
    onContinueSetup,
    leaveWithoutSaving,
  );

  return {
    onQuit,
    quitConfirmation,
    retryGenuineCheckOnContinue,
    quitRequested: quitConfirmationOpen,
  };
}
