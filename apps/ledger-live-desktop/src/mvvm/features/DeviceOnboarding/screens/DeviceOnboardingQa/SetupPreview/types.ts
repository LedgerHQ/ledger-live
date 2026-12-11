import type { DeviceModelId } from "@ledgerhq/device-management-kit";
import type { SetupScreenProps } from "@features/flow-device-onboarding";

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
export type PreviewConnection = "connected" | "reconnecting" | "failed";

export type SetupPreviewOption<TValue extends string> = Readonly<{ value: TValue; label: string }>;

export type SetupPreviewViewProps = Readonly<{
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
  connection: PreviewConnection;
  onConnectionChange: (connection: PreviewConnection) => void;
  dialogOnTop: PreviewToggle;
  onDialogOnTopChange: (value: PreviewToggle) => void;
  onRecoveryKeySupportChange: (support: PreviewToggle) => void;
  setup: SetupScreenProps | null;
}>;
