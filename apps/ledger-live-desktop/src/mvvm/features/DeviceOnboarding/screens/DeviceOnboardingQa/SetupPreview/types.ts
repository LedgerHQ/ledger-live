import type { DeviceModelId } from "@ledgerhq/device-management-kit";
import type {
  SetupScreenProps,
  UnseededIntroWebScreenProps,
} from "@features/flow-device-onboarding";
import type { RecoverNewSeedWebScreenProps } from "@features/flow-device-onboarding/web";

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

export type SetupPreviewScreen = "intro" | "setup" | "recover";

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
  intro: UnseededIntroWebScreenProps;
  recoverDetail: PreviewToggle;
  onRecoverDetailChange: (value: PreviewToggle) => void;
  recover: RecoverNewSeedWebScreenProps;
  recoverLastAction: string | null;
  onRecoverReplay: () => void;
  setup: SetupScreenProps | null;
}>;
