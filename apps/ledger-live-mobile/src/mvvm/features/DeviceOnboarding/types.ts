import type { Device } from "@ledgerhq/live-common/hw/actions/types";

export type DeviceUnlockSheetProps = Readonly<{
  deviceModelId: Device["modelId"];
  deviceName: string;
}>;
