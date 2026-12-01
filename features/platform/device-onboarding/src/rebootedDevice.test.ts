import { isRebootedDevice } from "./rebootedDevice";
import type { OnboardingDevice } from "./runTypes";

const stax: OnboardingDevice = {
  deviceId: "device-id",
  deviceName: "Ledger Stax",
  modelId: "stax",
  wired: false,
};

describe("isRebootedDevice", () => {
  it("recognises the same touchscreen after its BLE address and advertised name change", () => {
    const before = { ...stax, deviceName: "Ledger Stax 1A2B" };
    const after = { ...stax, deviceId: "new-ble-address", deviceName: "1A2B" };

    expect(isRebootedDevice(before, after)).toBe(true);
  });

  it("recognises a device that keeps its BLE address", () => {
    expect(isRebootedDevice(stax, { ...stax, deviceName: "other" })).toBe(true);
  });

  it("recognises a wired device whatever its USB id", () => {
    const before = { ...stax, wired: true };

    expect(isRebootedDevice(before, { ...before, deviceId: "usb:other", deviceName: null })).toBe(
      true,
    );
  });

  it("rejects a different model", () => {
    expect(isRebootedDevice(stax, { ...stax, modelId: "nanoX", deviceName: "Nano X" })).toBe(false);
  });

  it("rejects another device with another address and another name", () => {
    expect(isRebootedDevice(stax, { ...stax, deviceId: "other-address", deviceName: "Cold" })).toBe(
      false,
    );
  });
});
