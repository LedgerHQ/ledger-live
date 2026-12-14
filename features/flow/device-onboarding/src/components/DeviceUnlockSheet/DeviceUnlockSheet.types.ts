import type { DeviceActionModelId } from "@features/platform-device-action-content";

export type DeviceUnlockSheetProps = Readonly<{
  isOpen: boolean;
  deviceModelId: DeviceActionModelId | null;
  productName: string;
  deviceName?: string;
  testID?: string;
}>;

export type DeviceUnlockSheetViewProps = Readonly<{
  isOpen: boolean;
  deviceModelId: DeviceActionModelId | null;
  deviceName?: string;
  title: string;
  description: string;
  testID: string;
}>;
