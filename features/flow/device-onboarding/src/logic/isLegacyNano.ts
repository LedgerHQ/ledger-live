import { DeviceModelId } from "@ledgerhq/device-management-kit";

const legacyNanoModelIds = new Set<DeviceModelId>([
  DeviceModelId.NANO_S,
  DeviceModelId.NANO_SP,
  DeviceModelId.NANO_X,
]);

export function isLegacyNano(modelId: DeviceModelId | null | undefined): boolean {
  return modelId != null && legacyNanoModelIds.has(modelId);
}
