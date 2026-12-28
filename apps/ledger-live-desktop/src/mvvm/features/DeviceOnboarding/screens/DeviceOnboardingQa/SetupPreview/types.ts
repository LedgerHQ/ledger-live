import type { DeviceModelId } from "@ledgerhq/device-management-kit";
import type {
  SetupScreenProps,
  SuccessScreenProps,
  SyncOfferPhase,
  UnseededIntroScreenProps,
  UnseededSuccessScreenProps,
} from "@features/flow-device-onboarding";
import type {
  RecoverNewSeedWebScreenProps,
  RecoverRestoreWebScreenProps,
} from "@features/flow-device-onboarding/web";

export type SetupPreviewProps = Readonly<{
  onClose: () => void;
  onCloseAutoFocus?: () => void;
}>;

export type PreviewToggle = "on" | "off";

export type PreviewCheck =
  | "none"
  | "awaitingAllow"
  | "checking"
  | "declined"
  | "network"
  | "unknown"
  | "notGenuine";

export type SetupPreviewOption<TValue extends string> = Readonly<{ value: TValue; label: string }>;

export type SetupPreviewScreen =
  | "intro"
  | "setup"
  | "recover"
  | "restore"
  | "syncOffer"
  | "success"
  | "unseededSuccess";

export type PreviewSyncDevice = "unseeded" | "seeded";

export type PreviewSyncOffer = Readonly<{
  phase: SyncOfferPhase;
  device: PreviewSyncDevice;
  lastAction: string | null;
  onActivate: () => void;
  onSkip: () => void;
  onQuit: () => void;
  onContinue: () => void;
}>;

export type SetupPreviewViewProps = Readonly<{
  screens: readonly SetupPreviewOption<SetupPreviewScreen>[];
  screen: SetupPreviewScreen;
  onScreenChange: (screen: SetupPreviewScreen) => void;
  models: readonly SetupPreviewOption<DeviceModelId>[];
  modelId: DeviceModelId;
  onModelChange: (modelId: DeviceModelId) => void;
  machineStates: readonly SetupPreviewOption<string>[];
  machineState: string;
  onMachineStateChange: (machineState: string) => void;
  recoveryKeySupport: PreviewToggle;
  checkOptions: readonly SetupPreviewOption<PreviewCheck>[];
  check: PreviewCheck;
  onCheckChange: (check: PreviewCheck) => void;
  dialogOnTop: PreviewToggle;
  onDialogOnTopChange: (value: PreviewToggle) => void;
  onRecoveryKeySupportChange: (support: PreviewToggle) => void;
  counterfeitWarning: PreviewToggle;
  onCounterfeitWarningChange: (value: PreviewToggle) => void;
  syncPhases: readonly SetupPreviewOption<SyncOfferPhase>[];
  onSyncPhaseChange: (phase: SyncOfferPhase) => void;
  syncDevices: readonly SetupPreviewOption<PreviewSyncDevice>[];
  onSyncDeviceChange: (device: PreviewSyncDevice) => void;
  intro: UnseededIntroScreenProps;
  recoverDetail: PreviewToggle;
  onRecoverDetailChange: (value: PreviewToggle) => void;
  recover: RecoverNewSeedWebScreenProps;
  restore: RecoverRestoreWebScreenProps;
  recoverLastAction: string | null;
  onRecoverReplay: () => void;
  success: SuccessScreenProps;
  unseededSuccess: UnseededSuccessScreenProps;
  finishLastAction: string | null;
  onFinishReplay: () => void;
  setup: SetupScreenProps | null;
  syncOffer: PreviewSyncOffer;
}>;
