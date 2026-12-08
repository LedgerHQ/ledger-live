import { useMemo, useState } from "react";
import { DeviceModelId } from "@ledgerhq/device-management-kit";
import { toSetupStage, type OnboardingDevice } from "@features/flow-device-onboarding";
import { PREVIEW_COPY } from "./copy";
import { PREVIEW_MACHINE_STATES } from "./machineStates";
import { PREVIEW_MODELS } from "./previewPorts";
import type { SetupPreviewProps, SetupPreviewViewProps } from "./types";

const models = PREVIEW_MODELS.map(({ id, productName }) => ({ value: id, label: productName }));

export function useSetupPreviewViewModel({ onClose }: SetupPreviewProps): SetupPreviewViewProps {
  const [modelId, setModelId] = useState<DeviceModelId>(DeviceModelId.STAX);
  const [selectedMachineState, setSelectedMachineState] = useState(PREVIEW_MACHINE_STATES[0].value);

  const machineStates = useMemo(
    () =>
      PREVIEW_MACHINE_STATES.filter(
        ({ value }) => toSetupStage({ machineState: value, currentStep: null, modelId }) !== null,
      ),
    [modelId],
  );
  const machineState = machineStates.some(({ value }) => value === selectedMachineState)
    ? selectedMachineState
    : machineStates[0].value;

  const stage = useMemo(
    () => toSetupStage({ machineState, currentStep: null, modelId }),
    [machineState, modelId],
  );
  const device = useMemo<OnboardingDevice>(
    () => ({ id: "preview-device", name: PREVIEW_COPY.deviceName, modelId, wired: true }),
    [modelId],
  );

  return {
    models,
    modelId,
    onModelChange: setModelId,
    machineStates,
    machineState,
    onMachineStateChange: setSelectedMachineState,
    setup: stage
      ? { device, stage, checks: null, onQuit: onClose, onOpenExperimentalSettings: () => {} }
      : null,
    onClose,
  };
}
