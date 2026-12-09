import type { DeviceActionModelId } from "@features/platform-device-action-content";

export type PowerOnSheetProps = Readonly<{
  isOpen: boolean;
  deviceModelId: DeviceActionModelId | null;
  productName: string;
  deviceName?: string;
  suspended?: boolean;
  onQuit: () => void;
  testID?: string;
}>;

export type PowerOnSheetViewProps = Readonly<{
  isOpen: boolean;
  deviceModelId: DeviceActionModelId | null;
  deviceName?: string;
  title: string;
  suspended: boolean;
  onQuit: () => void;
  testID: string;
}>;
