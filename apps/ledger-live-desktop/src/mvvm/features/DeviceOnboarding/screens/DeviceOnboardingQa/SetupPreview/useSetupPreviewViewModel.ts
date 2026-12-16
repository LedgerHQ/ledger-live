import { useMemo, useState } from "react";
import { DeviceModelId } from "@ledgerhq/device-management-kit";
import {
  toSetupInfoCard,
  toSetupStage,
  type OnboardingDevice,
} from "@features/flow-device-onboarding";
import { PREVIEW_CHECKS, toPreviewChecks } from "./checks";
import { PREVIEW_COPY } from "./copy";
import { PREVIEW_MACHINE_STATES } from "./machineStates";
import { PREVIEW_MODELS } from "./previewPorts";
import type {
  PreviewCheck,
  PreviewToggle,
  SetupPreviewProps,
  SetupPreviewScreen,
  SetupPreviewViewProps,
} from "./types";

const screens = [
  { value: "intro", label: PREVIEW_COPY.introScreen },
  { value: "setup", label: PREVIEW_COPY.setupScreen },
  { value: "recover", label: PREVIEW_COPY.recoverScreen },
] as const;

const models = PREVIEW_MODELS.map(({ id, productName }) => ({ value: id, label: productName }));

export function useSetupPreviewViewModel({ onClose }: SetupPreviewProps): SetupPreviewViewProps {
  const [screen, setScreen] = useState<SetupPreviewScreen>("setup");
  const [modelId, setModelId] = useState<DeviceModelId>(DeviceModelId.STAX);
  const [selectedMachineState, setSelectedMachineState] = useState(PREVIEW_MACHINE_STATES[0].value);

  const [check, setCheck] = useState<PreviewCheck>("none");
  const [dialogOnTop, setDialogOnTop] = useState<PreviewToggle>("off");
  const [recoverDetail, setRecoverDetail] = useState<PreviewToggle>("on");
  const [recoverLastAction, setRecoverLastAction] = useState<string | null>(null);
  const [recoveryKeySupport, setRecoveryKeySupport] = useState<PreviewToggle>("on");
  const [counterfeitWarning, setCounterfeitWarning] = useState<PreviewToggle>("on");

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

  const reportsRecoveryKey = recoveryKeySupport === "on";

  return {
    screens,
    screen,
    onScreenChange: setScreen,
    models,
    modelId,
    onModelChange: setModelId,
    machineStates,
    machineState,
    onMachineStateChange: setSelectedMachineState,
    recoveryKeySupport,
    onRecoveryKeySupportChange: setRecoveryKeySupport,
    checkOptions: PREVIEW_CHECKS,
    check,
    onCheckChange: setCheck,
    dialogOnTop,
    onDialogOnTopChange: setDialogOnTop,
    counterfeitWarning,
    onCounterfeitWarningChange: setCounterfeitWarning,
    intro: {
      deviceModelId: modelId,
      counterfeitWarningEnabled: counterfeitWarning === "on",
      suspendSheets: dialogOnTop === "on",
      onFinish: () => setScreen("setup"),
    },
    recoverDetail,
    onRecoverDetailChange: setRecoverDetail,
    recover: {
      showsDetail: recoverDetail === "on",
      suspendSheets: dialogOnTop === "on",
      onSkip: () => setRecoverLastAction(PREVIEW_COPY.recoverSkip),
      onRemindLater: () => setRecoverLastAction(PREVIEW_COPY.recoverRemindLater),
      onOpenLiveApp: () => setRecoverLastAction(PREVIEW_COPY.recoverOpen),
      onClose,
    },
    recoverLastAction,
    onRecoverReplay: () => setRecoverLastAction(null),
    setup: stage
      ? {
          device,
          stage: { ...stage, infoCard: toSetupInfoCard(machineState, reportsRecoveryKey) },
          checks: toPreviewChecks(check, setCheck),
          reportsRecoveryKey,
          suspendSheets: dialogOnTop === "on",
          onQuit: onClose,
          onOpenExperimentalSettings: () => {},
        }
      : null,
  };
}
