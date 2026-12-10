import { DeviceModelId } from "@ledgerhq/types-devices";
import type { DeviceStatusGlyph } from "@features/flow-device-status";

export function toDeviceStatusGlyph(modelId: DeviceModelId): DeviceStatusGlyph {
  switch (modelId) {
    case DeviceModelId.stax:
      return "stax";
    case DeviceModelId.europa:
      return "flex";
    case DeviceModelId.apex:
      return "nanoGen5";
    default:
      return "nano";
  }
}
