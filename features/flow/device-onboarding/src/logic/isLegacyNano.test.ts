import { DeviceModelId } from "@ledgerhq/device-management-kit";
import { isLegacyNano } from "./isLegacyNano";

describe("isLegacyNano", () => {
  it.each([DeviceModelId.NANO_S, DeviceModelId.NANO_SP, DeviceModelId.NANO_X])(
    "should return true for legacy Nano model %s",
    modelId => {
      expect(isLegacyNano(modelId)).toBe(true);
    },
  );

  it.each([DeviceModelId.STAX, DeviceModelId.FLEX, DeviceModelId.APEX, null, undefined])(
    "should return false for non-legacy model %s",
    modelId => {
      expect(isLegacyNano(modelId)).toBe(false);
    },
  );
});
