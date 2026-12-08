import type { DeviceModelId } from "@ledgerhq/device-management-kit";
import type { SetupScreenProps } from "@features/flow-device-onboarding";

export type SetupPreviewProps = Readonly<{
  onClose: () => void;
  onCloseAutoFocus?: () => void;
}>;

export type SetupPreviewOption<TValue extends string> = Readonly<{ value: TValue; label: string }>;

export type SetupPreviewViewProps = Readonly<{
  models: readonly SetupPreviewOption<DeviceModelId>[];
  modelId: DeviceModelId;
  onModelChange: (modelId: DeviceModelId) => void;
  machineStates: readonly SetupPreviewOption<string>[];
  machineState: string;
  onMachineStateChange: (machineState: string) => void;
  setup: SetupScreenProps | null;
}>;
