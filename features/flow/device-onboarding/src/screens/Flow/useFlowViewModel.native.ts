import { useDeviceOnboardingFlowPorts } from "../../hooks/DeviceOnboardingFlowPortsProvider";
import type { FlowModel } from "./types";

export function useFlowViewModel(model: FlowModel) {
  const ports = useDeviceOnboardingFlowPorts();

  return {
    model,
    hasExperimentalHeader: ports.hasExperimentalHeader,
    counterfeitWarningEnabled: ports.counterfeitWarningEnabled,
    onOpenExperimentalSettings: ports.onOpenExperimentalSettings,
    renderDeviceUnlockSheet: ports.renderDeviceUnlockSheet,
    renderPowerOnSheet: ports.renderPowerOnSheet,
    renderQuitConfirmation: ports.renderQuitConfirmation,
  };
}

export type FlowViewProps = ReturnType<typeof useFlowViewModel>;
