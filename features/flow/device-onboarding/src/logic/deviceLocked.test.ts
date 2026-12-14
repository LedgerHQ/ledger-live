import { DeviceModelId } from "@ledgerhq/device-management-kit";
import { toDeviceUnlockSheetProps } from "./deviceLocked";

describe("toDeviceUnlockSheetProps", () => {
  it("should carry the model and the name of the device", () => {
    expect(
      toDeviceUnlockSheetProps({ modelId: DeviceModelId.STAX, deviceName: "Ledger Stax" }),
    ).toEqual({ deviceModelId: DeviceModelId.STAX, deviceName: "Ledger Stax" });
  });

  it("should use an empty name when the device has none", () => {
    expect(toDeviceUnlockSheetProps({ modelId: DeviceModelId.NANO_X }).deviceName).toBe("");
  });
});
