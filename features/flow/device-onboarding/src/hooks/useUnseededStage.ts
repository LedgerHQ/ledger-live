import { holdsUnseededStage, toUnseededStage } from "../logic/unseededSetup";
import { resumingChecksStage } from "../logic/toSetupStage";
import type { SetupScreenStage } from "../screens/Setup/types";
import { useHeldStage } from "./useHeldStage";

export type UseUnseededStageInput = Readonly<{
  unseeded: boolean;
  device: Readonly<{ modelId: string }> | null;
  machineState: string | null;
  /** Displayed state when a dismissal holds back a transition; defaults to `machineState`. */
  visibleState?: string | null;
  resumingSetupChecks?: boolean;
  currentStep: string | null;
  seeded: boolean;
  hasSetupProgress: boolean;
  reportsRecoveryKey: boolean;
  updateAfterSetup: boolean;
  osCheck: boolean;
}>;

export function useUnseededStage(input: UseUnseededStageInput): SetupScreenStage | null {
  const stageState = input.visibleState !== undefined ? input.visibleState : input.machineState;
  const stageOptions = {
    currentStep: input.currentStep,
    reportsRecoveryKey: input.reportsRecoveryKey,
    updateAfterSetup: input.updateAfterSetup,
    osCheck: input.osCheck,
    hasSetupProgress: input.hasSetupProgress,
  };
  const stage = input.unseeded ? toUnseededStage(input.device, stageState, stageOptions) : null;
  const holdsPrevious =
    input.unseeded &&
    holdsUnseededStage(input.machineState, {
      resumingSetupChecks: input.resumingSetupChecks,
      currentStep: input.currentStep,
      seeded: input.seeded,
      hasSetupProgress: input.hasSetupProgress,
      updateAfterSetup: input.updateAfterSetup,
      osCheck: input.osCheck,
    });
  let fallback: SetupScreenStage | null = null;
  if (stage === null && holdsPrevious) {
    fallback =
      input.resumingSetupChecks && input.device
        ? resumingChecksStage(input.device.modelId)
        : toUnseededStage(input.device, stageState, { ...stageOptions, hasSetupProgress: false });
  }

  return useHeldStage(stage, holdsPrevious, fallback);
}
