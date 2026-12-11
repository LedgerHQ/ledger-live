import { useMemo, useState } from "react";
import { DeviceModelId } from "@ledgerhq/device-management-kit";
import { dmkToLedgerDeviceIdMap } from "@ledgerhq/live-dmk-shared";
import type { DeviceInfo } from "@ledgerhq/types-live";
import { useSelector } from "LLD/hooks/redux";
import { CONNECTION_TYPES } from "~/renderer/analytics/hooks/variables";
import { languageSelector } from "~/renderer/reducers/settings";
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
] as const;

const models = PREVIEW_MODELS.map(({ id, productName }) => ({ value: id, label: productName }));

export function useSetupPreviewViewModel({ onClose }: SetupPreviewProps): SetupPreviewViewProps {
  const [screen, setScreen] = useState<SetupPreviewScreen>("setup");
  const [modelId, setModelId] = useState<DeviceModelId>(DeviceModelId.STAX);
  const [selectedMachineState, setSelectedMachineState] = useState(PREVIEW_MACHINE_STATES[0].value);

  const [check, setCheck] = useState<PreviewCheck>("none");
  const [dialogOnTop, setDialogOnTop] = useState<PreviewToggle>("off");
  const [recoveryKeySupport, setRecoveryKeySupport] = useState<PreviewToggle>("on");
  const [languageDialog, setLanguageDialog] = useState<PreviewToggle>("off");
  const currentLanguage = useSelector(languageSelector);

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
    onStartFromIntro: () => setScreen("setup"),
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
    languageDialog,
    onLanguageDialogChange: setLanguageDialog,
    languageDialogProps:
      languageDialog === "on"
        ? {
            deviceModelInfo: {
              modelId: dmkToLedgerDeviceIdMap[modelId],
              deviceInfo: {} as DeviceInfo,
              apps: [],
            },
            currentLanguage,
            analyticsContext: "Page DeviceOnboardingQa",
            analyticsPayload: {
              deviceType: dmkToLedgerDeviceIdMap[modelId],
              connectionType: CONNECTION_TYPES.USB,
            },
            onClose: () => setLanguageDialog("off"),
          }
        : null,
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
