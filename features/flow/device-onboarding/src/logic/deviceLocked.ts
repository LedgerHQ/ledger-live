export const deviceLockedState = "deviceLocked";

export type UnlockSheetDevice<ModelId extends string> = Readonly<{
  modelId: ModelId;
  deviceName?: string | null;
}>;

export function toDeviceUnlockSheetProps<ModelId extends string>(
  device: UnlockSheetDevice<ModelId>,
): Readonly<{ deviceModelId: ModelId; deviceName: string }> {
  return { deviceModelId: device.modelId, deviceName: device.deviceName ?? "" };
}
