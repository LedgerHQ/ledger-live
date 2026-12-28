import { useMemo, useState } from "react";
import { DeviceModelId } from "@ledgerhq/device-management-kit";
import {
  toSetupInfoCard,
  toSetupStage,
  type OnboardingDevice,
} from "@features/flow-device-onboarding";
import type { SyncOfferPhase } from "@features/flow-device-onboarding/web";
import { PREVIEW_CHECKS, toPreviewChecks } from "./checks";
import { PREVIEW_COPY } from "./copy";
import { PREVIEW_MACHINE_STATES } from "./machineStates";
import { PREVIEW_MODELS } from "./previewPorts";
import type {
  PreviewCheck,
  PreviewSyncDevice,
  PreviewToggle,
  SetupPreviewProps,
  SetupPreviewScreen,
  SetupPreviewViewProps,
} from "./types";

const screens = [
  { value: "intro", label: PREVIEW_COPY.introScreen },
  { value: "setup", label: PREVIEW_COPY.setupScreen },
  { value: "recover", label: PREVIEW_COPY.recoverScreen },
  { value: "restore", label: PREVIEW_COPY.restoreScreen },
  { value: "syncOffer", label: PREVIEW_COPY.syncOfferScreen },
  { value: "success", label: PREVIEW_COPY.successScreen },
  { value: "unseededSuccess", label: PREVIEW_COPY.unseededSuccessScreen },
] as const;

const syncPhases = [
  { value: "offer", label: PREVIEW_COPY.syncPhaseOffer },
  { value: "synchronizing", label: PREVIEW_COPY.syncPhaseSynchronizing },
  { value: "success", label: PREVIEW_COPY.syncPhaseSuccess },
] as const;

const syncDevices = [
  { value: "unseeded", label: PREVIEW_COPY.syncDeviceUnseeded },
  { value: "seeded", label: PREVIEW_COPY.syncDeviceSeeded },
] as const;

const models = PREVIEW_MODELS.map(({ id, productName }) => ({ value: id, label: productName }));

export function useSetupPreviewViewModel({ onClose }: SetupPreviewProps): SetupPreviewViewProps {
  const [screen, setScreen] = useState<SetupPreviewScreen>("setup");
  const [modelId, setModelId] = useState<DeviceModelId>(DeviceModelId.STAX);
  const [selectedMachineState, setSelectedMachineState] = useState(PREVIEW_MACHINE_STATES[0].value);

  const [check, setCheck] = useState<PreviewCheck>("none");
  const [dialogOnTop, setDialogOnTop] = useState<PreviewToggle>("off");
  const [recoverDetail, setRecoverDetail] = useState<PreviewToggle>("on");
  const [finishLastAction, setFinishLastAction] = useState<string | null>(null);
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

  const [syncPhase, setSyncPhase] = useState<SyncOfferPhase>("offer");
  const [syncDevice, setSyncDevice] = useState<PreviewSyncDevice>("unseeded");
  const [lastAction, setLastAction] = useState<string | null>(null);

  const reportsRecoveryKey = recoveryKeySupport === "on";

  return {
    screens,
    screen,
    onScreenChange: next => {
      setFinishLastAction(null);
      setRecoverLastAction(null);
      setScreen(next);
    },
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
    syncPhases,
    onSyncPhaseChange: setSyncPhase,
    syncDevices,
    onSyncDeviceChange: setSyncDevice,
    syncOffer: {
      phase: syncPhase,
      device: syncDevice,
      lastAction,
      onActivate: () => {
        setLastAction("activate");
        setSyncPhase("synchronizing");
      },
      onSkip: () => setLastAction("skip"),
      onQuit: () => setLastAction("quit"),
      onContinue: () => setLastAction("continue"),
    },
    intro: {
      deviceModelId: modelId,
      counterfeitWarningEnabled: counterfeitWarning === "on",
      suspendSheets: dialogOnTop === "on",
      onFinish: () => {
        setScreen("setup");
        return true;
      },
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
    restore: {
      deviceType: modelId,
      deviceVersions: {},
      onClose: () => setRecoverLastAction(PREVIEW_COPY.restoreClose),
      onContinue: () => setRecoverLastAction(PREVIEW_COPY.restoreContinue),
    },
    recoverLastAction,
    onRecoverReplay: () => setRecoverLastAction(null),
    success: { onFinish: () => setFinishLastAction(PREVIEW_COPY.finishDone) },
    unseededSuccess: { onDone: () => setFinishLastAction(PREVIEW_COPY.finishDone) },
    finishLastAction,
    onFinishReplay: () => setFinishLastAction(null),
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
