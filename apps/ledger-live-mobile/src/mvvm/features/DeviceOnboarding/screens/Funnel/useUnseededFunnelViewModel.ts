import type { Device } from "@ledgerhq/live-common/hw/actions/types";
import type { FunnelProps } from "@features/platform-device-onboarding-analytics";
import type { HostOnboardingEvent } from "@features/platform-device-onboarding";
import {
  doneState,
  holdsUnseededStage,
  isOsCheckAfterSetup,
  restoreRecoverState,
  setupRecoversDrop,
  toSetupChecks,
  toUnseededDone,
  toUnseededStage,
  useContinueChecks,
  useHeldStage,
  useLatched,
  useSessionReconnect,
  type RestoreDismissal,
} from "@features/flow-device-onboarding";
import type { SetupScreenProps } from "LLM/features/DeviceOnboarding/screens/Setup";

export type UnseededFunnelInput = {
  machineState: string | null;
  liveMachineState: string | null;
  restoreDismissal: RestoreDismissal;
  onboardedOnEntry: boolean | null;
  /** The Nano holds its OS update until it is seeded, so it shows the OS check as its last step. */
  updateAfterSetup?: boolean;
  /** The device is seeded: a check now is the OS check held back until setup. */
  seeded?: boolean;
  /** The funnel already reconnects a switched-off device: Setup must not start a second attempt. */
  funnelRecoversDrop?: boolean;
  currentStep: string | null;
  /** The setup step last reached on this device: set once the setup started, kept across reconnects. */
  currentSetupStep: string | null;
  seedPath: string | null;
  /** The user already left the Recover pitch (skip, remind later, or back from Recover). */
  pastRecover: boolean;
  recoverAvailable: boolean;
  checksPaused: boolean;
  genuineFailureKind: string | null;
  deviceNotGenuine: boolean;
  firmwareVersion: string | null;
  availableFirmwareVersion: string | null;
  firmwareDeclined: boolean;
  /** The machine's `skipNeedsConfirmation`: the user left the update screen without updating. */
  skipNeedsConfirmation: boolean;
  reportsRecoveryKey: boolean;
  device: Device | null;
  /** Set for a tracked unseeded funnel: the setup screen sends its sheet events with these. */
  funnelProps?: FunnelProps | null;
  connectionError: string | null;
  suspendSheets: boolean;
  reconnect: () => void;
  send: (event: HostOnboardingEvent) => void;
  onQuit: () => void;
};

export type UnseededFunnelModel =
  | { status: "setup"; setup: SetupScreenProps }
  | { status: "recoverRestore"; dismiss: () => void }
  | { status: "recoverNewSeed" }
  | { status: "success"; sawRecoverPitch: boolean };

export function useUnseededFunnelViewModel(input: UnseededFunnelInput): UnseededFunnelModel | null {
  const { device, machineState, liveMachineState, send } = input;
  const { dismiss: dismissRestore, visibleState } = input.restoreDismissal;

  const unseeded = input.onboardedOnEntry === false && device !== null && machineState !== null;
  const updateAfterSetup = useLatched(unseeded && input.updateAfterSetup === true);
  const osCheck = isOsCheckAfterSetup(machineState, input.seeded === true, updateAfterSetup);
  const hasSetupProgress = input.seeded === true || input.currentSetupStep != null;
  const stage = unseeded
    ? toUnseededStage(device, visibleState, {
        currentStep: input.currentStep,
        reportsRecoveryKey: input.reportsRecoveryKey,
        updateAfterSetup,
        osCheck,
        hasSetupProgress,
      })
    : null;
  const holdsPrevious =
    unseeded &&
    holdsUnseededStage(machineState, {
      currentStep: input.currentStep,
      seeded: input.seeded === true,
      hasSetupProgress,
      updateAfterSetup,
      osCheck,
    });

  const visibleStage = useHeldStage(stage, holdsPrevious);
  const connection = useSessionReconnect({
    dropped:
      unseeded &&
      visibleStage !== null &&
      setupRecoversDrop(liveMachineState, input.funnelRecoversDrop),
    error: input.connectionError,
    connect: input.reconnect,
  });
  useContinueChecks(unseeded, liveMachineState, send);

  if (unseeded && machineState === doneState) return toUnseededDone(input);
  if (unseeded && visibleState === restoreRecoverState) {
    return { status: "recoverRestore", dismiss: dismissRestore };
  }
  if (!unseeded || !visibleStage || !device || !machineState) return null;

  return {
    status: "setup",
    setup: {
      device,
      stage: visibleStage,
      suspendSheets: input.suspendSheets,
      reportsRecoveryKey: input.reportsRecoveryKey,
      connection,
      firmwareDeclined: input.firmwareDeclined,
      checks: toSetupChecks(input, machineState, osCheck),
      funnelProps: input.funnelProps ?? null,
      onQuit: input.onQuit,
    },
  };
}
