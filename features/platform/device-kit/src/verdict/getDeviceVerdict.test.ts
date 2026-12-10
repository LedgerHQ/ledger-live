import { DeviceVerdicts, getDeviceVerdict } from "./getDeviceVerdict";

describe("getDeviceVerdict", () => {
  it("is Not connected before anything else", () => {
    expect(
      getDeviceVerdict({ isConnected: false, isLocked: true, isOsTooOld: true, batteryPercent: 5 }),
    ).toBe(DeviceVerdicts.NotConnected);
  });

  it("is Dropped when another device stays connected", () => {
    expect(getDeviceVerdict({ isConnected: false, hasOtherConnectedDevices: true })).toBe(
      DeviceVerdicts.Dropped,
    );
  });

  it("is Locked before Update needed and Battery low", () => {
    expect(
      getDeviceVerdict({ isConnected: true, isLocked: true, isOsTooOld: true, batteryPercent: 5 }),
    ).toBe(DeviceVerdicts.Locked);
  });

  it("is Update needed before Battery low", () => {
    expect(getDeviceVerdict({ isConnected: true, isOsTooOld: true, batteryPercent: 5 })).toBe(
      DeviceVerdicts.UpdateNeeded,
    );
  });

  it("is Battery low under 15 %", () => {
    expect(getDeviceVerdict({ isConnected: true, batteryPercent: 14 })).toBe(
      DeviceVerdicts.BatteryLow,
    );
    expect(getDeviceVerdict({ isConnected: true, batteryPercent: 15 })).toBe(DeviceVerdicts.Ready);
  });

  it("is Ready when the unknown facts are missing", () => {
    expect(getDeviceVerdict({ isConnected: true })).toBe(DeviceVerdicts.Ready);
  });
});
