import type { DeviceModelId } from "@ledgerhq/device-management-kit";
import type { SetupScreenProps } from "@features/flow-device-onboarding";
import type { DeviceLanguageDialogProps } from "../../../components/DeviceLanguageDialog/types";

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

export type SetupPreviewScreen = "intro" | "setup";

export type SetupPreviewViewProps = Readonly<{
  screens: readonly SetupPreviewOption<SetupPreviewScreen>[];
  screen: SetupPreviewScreen;
  onScreenChange: (screen: SetupPreviewScreen) => void;
  onStartFromIntro: () => void;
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
  languageDialog: PreviewToggle;
  onLanguageDialogChange: (value: PreviewToggle) => void;
  languageDialogProps: DeviceLanguageDialogProps | null;
  setup: SetupScreenProps | null;
}>;
