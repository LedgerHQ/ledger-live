import { DeviceModelId } from "@ledgerhq/types-devices";
import { renderHook } from "tests/testSetup";
import { useConnectedDeviceName } from "../useConnectedDeviceName";

describe("useConnectedDeviceName", () => {
  it("names a USB device without a name after its model", () => {
    const device = { deviceId: "usb-1", modelId: DeviceModelId.nanoSP, wired: true };
    const { result } = renderHook(() => useConnectedDeviceName(), {
      initialState: { devices: { currentDevice: device, devices: [device] } },
    });

    expect(result.current).toBe("Ledger Nano S Plus");
  });

  it("prefers the name the device carries", () => {
    const device = {
      deviceId: "ble-1",
      modelId: DeviceModelId.stax,
      wired: false,
      deviceName: "Lily's Stax",
    };
    const { result } = renderHook(() => useConnectedDeviceName(), {
      initialState: { devices: { currentDevice: device, devices: [device] } },
    });

    expect(result.current).toBe("Lily's Stax");
  });

  it("is empty with no connected device", () => {
    const { result } = renderHook(() => useConnectedDeviceName(), {
      initialState: { devices: { currentDevice: null, devices: [] } },
    });

    expect(result.current).toBe("");
  });
});
