import { useDeviceOnboardingFlowPorts } from "../../hooks/DeviceOnboardingFlowPortsProvider";
import { useCommittedFlowModel } from "../../hooks/useCommittedFlowModel";
import { flowTransitionKey } from "../../logic/transientScreen";
import type { FlowModel } from "./types";

export function useFlowViewModel(model: FlowModel) {
  const ports = useDeviceOnboardingFlowPorts();
  const committedModel = useCommittedFlowModel(model);

  return {
    model: committedModel,
    transitionKey: flowTransitionKey(committedModel),
    hasExperimentalHeader: ports.hasExperimentalHeader,
    counterfeitWarningEnabled: ports.counterfeitWarningEnabled,
    onOpenExperimentalSettings: ports.onOpenExperimentalSettings,
    renderDeviceUnlockSheet: ports.renderDeviceUnlockSheet,
    renderPowerOnSheet: ports.renderPowerOnSheet,
    renderQuitConfirmation: ports.renderQuitConfirmation,
  };
}

export type FlowViewProps = ReturnType<typeof useFlowViewModel>;
