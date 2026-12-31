import {
  asChecksState,
  isFirmwareCheckFailed,
  OnboardingStep,
  SeedPath,
  updateWaitsForSeed,
  type FirmwareVersionInput,
} from "@features/platform-device-onboarding";
import type { SetupChecksProps, SetupScreenStage } from "../screens/Setup/types";
import { toChecksHandlers, type ChecksEvent } from "./checksHandlers";
import { toChecksError, toChecksScreenState, toFirmwareUpdate } from "./checksPhase";
import { deviceLockedState } from "./deviceLocked";
import { toSetupInfoCard } from "./toSetupInfoCard";
import { toSetupStage } from "./toSetupStage";

export const restoreRecoverState = "deviceSetup.restoreRecover";
export const restoreChoiceState = "deviceSetup.restoreChoice";
export const checksSucceededState = "checks.checksSucceeded";
export const doneState = "done";
const waitingState = "deviceSetup.waiting";
const droppedState = "awaitingSession";
const setupExitState = "setupExit";
const statesThatKeepTheStage = new Set([deviceLockedState, "readingState", droppedState]);
/** The device reboots after the held-back OS update: the OS check stays the shown step. */
const statesAfterHeldBackUpdate = new Set(["awaitingSessionAfterFirmwareUpdate", "routing"]);
const interactiveChecksStates = new Set([
  "checks.checksIdle",
  "checks.genuineFailed",
  "checks.notGenuineSupport",
  "checks.firmwareCheckFailed",
  "checks.firmwareUpdateOffered",
]);

/** An unseeded Nano whose OS update waits for the seed, or an update already flagged to wait. */
export function holdsUpdateUntilSetup(
  context:
    | Readonly<{
        updateAfterSetup?: boolean;
        firmwareVersion: string | null;
        onboardedOnEntry: boolean | null;
        deviceModelId: FirmwareVersionInput["deviceModelId"];
      }>
    | null
    | undefined,
): boolean {
  if (!context) return false;
  if (context.updateAfterSetup) return true;
  if (context.firmwareVersion === null || context.onboardedOnEntry !== false) return false;
  return updateWaitsForSeed({
    currentVersion: context.firmwareVersion,
    deviceModelId: context.deviceModelId,
    isOnboarded: false,
  });
}

/** The seeded Nano checks the OS update it held back: the setup screen shows it as the last step. */
export function isOsCheckAfterSetup(
  machineState: string | null,
  seeded: boolean,
  updateAfterSetup: boolean,
) {
  if (!updateAfterSetup || !seeded || machineState === null) return false;
  return (
    asChecksState(machineState)?.startsWith("checks.") === true || machineState === setupExitState
  );
}

export function waitsForUpdatedDevice(
  machineState: string | null,
  seeded: boolean,
  updateAfterSetup: boolean,
): boolean {
  if (!updateAfterSetup || !seeded || machineState === null) return false;
  return statesAfterHeldBackUpdate.has(machineState);
}

export function holdsPreviousStage(
  machineState: string | null,
  currentStep: string | null,
): boolean {
  if (machineState === null) return false;
  const holdsDuringSafetyWarning =
    machineState.startsWith("deviceSetup.") && currentStep === OnboardingStep.SafetyWarning;
  return (
    machineState === waitingState ||
    holdsDuringSafetyWarning ||
    statesThatKeepTheStage.has(machineState)
  );
}

/** Keeps the previous setup stage during silent reconnect checks and firmware reboots. */
export function holdsStageAfterSetup(
  machineState: string | null,
  hasSetupProgress: boolean,
  osCheck: boolean,
): boolean {
  if (!hasSetupProgress || osCheck || machineState === null) return false;
  const checksState = asChecksState(machineState);
  if (checksState?.startsWith("checks.")) {
    return !interactiveChecksStates.has(checksState);
  }
  return machineState === "routing" || machineState === "awaitingSessionAfterFirmwareUpdate";
}

/** Whether the setup screen keeps its previous stage on screen for this machine state. */
export function holdsUnseededStage(
  machineState: string | null,
  options: Readonly<{
    resumingSetupChecks?: boolean;
    currentStep: string | null;
    seeded: boolean;
    hasSetupProgress: boolean;
    updateAfterSetup: boolean;
    osCheck: boolean;
  }>,
): boolean {
  return (
    options.resumingSetupChecks === true ||
    waitsForUpdatedDevice(machineState, options.seeded, options.updateAfterSetup) ||
    holdsStageAfterSetup(machineState, options.hasSetupProgress, options.osCheck) ||
    holdsPreviousStage(machineState, options.currentStep)
  );
}

/** Setup reconnects a dropped session itself, unless the funnel already recovers the device. */
export function setupRecoversDrop(
  liveMachineState: string | null,
  funnelRecoversDrop: boolean | undefined,
): boolean {
  return liveMachineState === droppedState && funnelRecoversDrop !== true;
}

export function toUnseededStage(
  device: Readonly<{ modelId: string }> | null,
  machineState: string | null,
  options: Readonly<{
    currentStep: string | null;
    reportsRecoveryKey: boolean;
    updateAfterSetup: boolean;
    osCheck: boolean;
    /** The setup started on this session or an earlier one: a reconnect keeps its stage. */
    hasSetupProgress: boolean;
  }>,
): SetupScreenStage | null {
  if (!device || !machineState) return null;
  if (holdsStageAfterSetup(machineState, options.hasSetupProgress, options.osCheck)) return null;
  const stage = toSetupStage({
    machineState,
    modelId: device.modelId,
    currentStep: options.currentStep,
    updateAfterSetup: options.updateAfterSetup,
    osCheck: options.osCheck,
  });
  if (!stage) return null;
  const infoCard = toSetupInfoCard(machineState, options.reportsRecoveryKey);
  return infoCard ? { ...stage, infoCard } : stage;
}

export type UnseededDone =
  | { status: "recoverNewSeed" }
  | { status: "success"; sawRecoverPitch: boolean };

export function toUnseededDone(
  input: Readonly<{ seedPath: string | null; pastRecover: boolean; recoverAvailable: boolean }>,
): UnseededDone | null {
  if (input.seedPath !== SeedPath.NewSeed) return null;
  if (!input.recoverAvailable) return { status: "success", sawRecoverPitch: false };
  if (!input.pastRecover) return { status: "recoverNewSeed" };
  return { status: "success", sawRecoverPitch: true };
}

type SetupChecksInput = Readonly<{
  checksPaused: boolean;
  genuineFailureKind: string | null;
  deviceNotGenuine: boolean;
  firmwareVersion: string | null;
  availableFirmwareVersion: string | null;
  /** The machine's `skipNeedsConfirmation`: the user left the update screen without updating. */
  skipNeedsConfirmation: boolean;
  send: (event: ChecksEvent) => unknown;
}>;

export function toSetupChecks(
  input: SetupChecksInput,
  rawMachineState: string,
  osCheck: boolean,
): SetupChecksProps | null {
  const machineState = asChecksState(rawMachineState) ?? rawMachineState;
  if (!machineState.startsWith("checks.")) return null;
  const state = toChecksScreenState(machineState, input.checksPaused, false);
  if (!state) return null;

  const send = input.send;
  return {
    state,
    error: toChecksError(machineState, input.genuineFailureKind),
    deviceNotGenuine: input.deviceNotGenuine,
    update: toFirmwareUpdate(input.firmwareVersion, input.availableFirmwareVersion),
    confirmSkipUpdate: input.skipNeedsConfirmation,
    ...toChecksHandlers({ machineState, send }),
    ...(osCheck && isFirmwareCheckFailed(machineState)
      ? { onSkipFirmwareCheck: () => send({ type: "SKIP" }) }
      : {}),
  };
}

export function sameStage(next: SetupScreenStage, held: SetupScreenStage | null) {
  return (
    held !== null &&
    held.kind === next.kind &&
    held.index === next.index &&
    held.total === next.total &&
    held.indicator === next.indicator &&
    held.detail === next.detail &&
    held.infoCard === next.infoCard
  );
}
