import { assign } from "xstate";
import { firmwareForNewSession, firmwareForReadVersion } from "./firmwareCheckState";
import { isSetupStep, isWelcomeStep } from "../types.internals";
import {
  isRecoveryKeyBackupInProgress,
  OnboardingStep,
  RecoveryKeyStatus,
  SeedPath,
  type DeviceOnboardingContext,
  type DeviceOnboardingExitReason,
  type DeviceOnboardingInput,
  type DeviceOnboardingOutput,
  type GenuineVerdict,
  type OnboardingEvent,
} from "../types";

export type ExitOutput = { reason: DeviceOnboardingExitReason };

export function initialContext(input: DeviceOnboardingInput): DeviceOnboardingContext {
  return {
    ...input,
    connectUnseededDevice: input.connectUnseededDevice ?? false,
    // A caller that does not pass it keeps the seeded checks, as before this flag existed.
    connectSeededDevice: input.connectSeededDevice ?? true,
    lastDeviceState: null,
    firmwareVersion: null,
    hasStarted: false,
    isOnboarded: false,
    onboardedOnEntry: null,
    firmwareVersionOnEntry: null,
    genuineVerdict: null,
    lastGenuineFailure: null,
    onEarlyCheckScreen: false,
    checksPaused: false,
    pollingPaused: false,
    successAcknowledgedOnSession: null,
    firmware: null,
    dismissedFirmwareVersion: null,
    returningFromFirmwareUpdate: false,
    skipNeedsConfirmation: false,
    updateAfterSetup: false,
    currentSetupStep: null,
    seedPath: null,
    recoveryKeyBackupOpen: false,
  };
}

const seedPathByStep = new Map<OnboardingStep, SeedPath>([
  [OnboardingStep.NewDevice, SeedPath.NewSeed],
  [OnboardingStep.NewDeviceConfirming, SeedPath.NewSeed],
  [OnboardingStep.RestoreSeed, SeedPath.RestorePhrase],
  [OnboardingStep.RecoverRestore, SeedPath.Recover],
  [OnboardingStep.RestoreCharon, SeedPath.RecoveryKey],
]);

function recoveryKeyBackupStillOpen(open: boolean, status: RecoveryKeyStatus | null): boolean {
  if (status === null || status === RecoveryKeyStatus.Unknown) {
    return open;
  }

  return isRecoveryKeyBackupInProgress(status);
}

export function currentVerdict(
  context: Pick<DeviceOnboardingContext, "sessionId" | "genuineVerdict">,
): GenuineVerdict | null {
  const { genuineVerdict } = context;

  if (genuineVerdict === null || genuineVerdict.sessionId !== context.sessionId) {
    return null;
  }

  return genuineVerdict;
}

export function exitContract(
  context: DeviceOnboardingContext,
  output: unknown,
): DeviceOnboardingOutput {
  return {
    sessionId: context.sessionId,
    device: { id: context.deviceId, modelId: context.deviceModelId },
    reason: (output as ExitOutput).reason,
  };
}

const clearedSetupProgress = {
  currentSetupStep: null,
  seedPath: null,
  recoveryKeyBackupOpen: false,
  pollingPaused: false,
} as const;

const update = assign<DeviceOnboardingContext, OnboardingEvent, undefined, OnboardingEvent, never>;

export const contextActions = {
  rememberDeviceState: update(({ context, event }) => {
    if (event.type !== "DEVICE_STATE_READ") {
      return {};
    }

    const restarted =
      !event.state.isOnboarded &&
      isWelcomeStep(event.state.currentOnboardingStep) &&
      context.currentSetupStep !== null;

    const firmware = firmwareForReadVersion(
      context.firmware,
      context.dismissedFirmwareVersion,
      event.firmwareVersion,
    );

    return {
      lastDeviceState: event.state,
      isOnboarded: event.state.isOnboarded,
      onboardedOnEntry: context.onboardedOnEntry ?? event.state.isOnboarded,
      firmwareVersion: event.firmwareVersion,
      firmwareVersionOnEntry: context.firmwareVersionOnEntry ?? event.firmwareVersion,
      firmware,
      dismissedFirmwareVersion: firmware === null ? null : context.dismissedFirmwareVersion,
      recoveryKeyBackupOpen: recoveryKeyBackupStillOpen(
        context.recoveryKeyBackupOpen,
        event.state.recoveryKeyStatus,
      ),
      ...(restarted ? clearedSetupProgress : {}),
    };
  }),
  rememberUnreadableDeviceState: update(({ context, event }) => {
    if (event.type !== "DEVICE_STATE_UNREADABLE") {
      return {};
    }

    const firmware = firmwareForReadVersion(
      context.firmware,
      context.dismissedFirmwareVersion,
      event.firmwareVersion,
    );

    return {
      lastDeviceState: null,
      isOnboarded: event.isOnboarded,
      onboardedOnEntry: context.onboardedOnEntry ?? event.isOnboarded,
      firmwareVersion: event.firmwareVersion,
      firmwareVersionOnEntry: context.firmwareVersionOnEntry ?? event.firmwareVersion,
      firmware,
      dismissedFirmwareVersion: firmware === null ? null : context.dismissedFirmwareVersion,
    };
  }),
  rememberStart: update({ hasStarted: true }),
  enterEarlyCheckScreen: update({ onEarlyCheckScreen: true }),
  leaveEarlyCheckScreen: update({ onEarlyCheckScreen: false }),
  rememberGenuineChecked: update(({ context }) => ({
    genuineVerdict: { sessionId: context.sessionId, isGenuine: true },
    lastGenuineFailure: null,
  })),
  rememberGenuineFailure: update(({ context, event }) => {
    if (!("failure" in event)) {
      return {};
    }

    const verdict =
      event.type === "DEVICE_NOT_GENUINE"
        ? { sessionId: context.sessionId, isGenuine: false }
        : context.genuineVerdict;

    return {
      genuineVerdict: verdict,
      lastGenuineFailure: { kind: event.type, failure: event.failure },
    };
  }),
  forgetGenuineFailure: update({ lastGenuineFailure: null }),
  // An answered update no longer waits for the setup, even when answered in the checks again.
  rememberFirmwareUpToDate: update({
    firmware: { kind: "upToDate" },
    dismissedFirmwareVersion: null,
    updateAfterSetup: false,
    skipNeedsConfirmation: false,
  }),
  rememberFirmwareDeclined: update(({ context }) => ({
    firmware: { kind: "declined" },
    dismissedFirmwareVersion: context.firmwareVersion,
    updateAfterSetup: false,
    skipNeedsConfirmation: false,
  })),
  rememberFirmwareSkipped: update(({ context }) => ({
    firmware: { kind: "skipped" },
    dismissedFirmwareVersion: context.firmwareVersion,
    updateAfterSetup: false,
    skipNeedsConfirmation: false,
  })),
  deferUpdate: update({
    firmware: { kind: "deferred" },
    dismissedFirmwareVersion: null,
    updateAfterSetup: true,
  }),
  // The ready step reports the seed, but only DEVICE_STATE_READ set `isOnboarded` so far.
  rememberOnboarded: update(({ event }) => {
    if (event.type !== "STEP_CHANGED") {
      return {};
    }

    return { isOnboarded: event.state.isOnboarded };
  }),
  // Cleared as the update starts: the device comes back seeded and must not be offered it again.
  rememberAvailableUpdate: update(({ event }) => {
    if (event.type !== "FIRMWARE_UPDATE_AVAILABLE") {
      return {};
    }

    return {
      firmware: { kind: "offered", update: event.output.availableUpdate },
      dismissedFirmwareVersion: null,
    };
  }),
  forgetFirmwareCheck: update({ firmware: null, dismissedFirmwareVersion: null }),
  rememberUpdateFlowClosed: update(({ event }) =>
    event.type === "FIRMWARE_UPDATE_FLOW_CLOSED"
      ? { skipNeedsConfirmation: event.reason === "userClosed" }
      : {},
  ),
  rememberUpdateReconnect: update(({ event }) =>
    event.type === "FIRMWARE_UPDATE_RECONNECT_REQUIRED" && event.updated === false
      ? { skipNeedsConfirmation: true }
      : {},
  ),
  clearSkipNeedsConfirmation: update({ skipNeedsConfirmation: false }),
  startReturningFromFirmwareUpdate: update({ returningFromFirmwareUpdate: true }),
  finishReturningFromFirmwareUpdate: update({ returningFromFirmwareUpdate: false }),
  // Cleared before the rebooted session id is known, so a reused id still repeats the genuine check.
  clearGenuineVerdict: update({
    genuineVerdict: null,
    lastGenuineFailure: null,
    checksPaused: false,
    pollingPaused: false,
    successAcknowledgedOnSession: null,
  }),
  // The polling pause is not reset here: the Recover app still owns the device on the new session.
  startNewSession: update(({ context, event }) => {
    if (event.type !== "SESSION_READY" && event.type !== "SESSION_CHANGED") {
      return {};
    }

    return {
      sessionId: event.sessionId,
      firmware: firmwareForNewSession(context.firmware),
      lastGenuineFailure: null,
      checksPaused: false,
    };
  }),
  // The update reboots the device onto a new session: it goes through the genuine check again.
  forgetAttestationAfterUpdate: update(({ event }) => {
    if (event.type !== "FIRMWARE_UPDATE_FLOW_CLOSED") {
      return {};
    }

    return {
      sessionId: event.sessionId,
      genuineVerdict: null,
      successAcknowledgedOnSession: null,
    };
  }),
  acknowledgeSuccess: update(({ context }) => ({
    successAcknowledgedOnSession: context.sessionId,
  })),
  pauseChecks: update({ checksPaused: true }),
  resumeChecks: update({ checksPaused: false }),
  pausePolling: update({ pollingPaused: true }),
  resumePolling: update({ pollingPaused: false }),
  rememberSetupStep: update(({ context, event }) => {
    if (event.type !== "STEP_CHANGED") {
      return {};
    }

    const seedPath = seedPathByStep.get(event.state.currentOnboardingStep);

    return {
      lastDeviceState: event.state,
      currentSetupStep: isSetupStep(event.state.currentOnboardingStep)
        ? event.state.currentOnboardingStep
        : context.currentSetupStep,
      seedPath: seedPath ?? context.seedPath,
      recoveryKeyBackupOpen: recoveryKeyBackupStillOpen(
        context.recoveryKeyBackupOpen,
        event.state.recoveryKeyStatus,
      ),
    };
  }),
  forgetSetupProgress: update(clearedSetupProgress),
};
