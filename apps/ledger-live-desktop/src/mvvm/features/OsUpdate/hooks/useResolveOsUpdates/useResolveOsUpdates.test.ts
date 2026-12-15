import { DeviceModelId as DmkDeviceModelId } from "@ledgerhq/device-management-kit";
import { DeviceModelId } from "@ledgerhq/types-devices";
import type { DeviceInfo } from "@ledgerhq/types-live";
import { useResolveOsUpdates as useResolveDeviceOsUpdates } from "@features/platform-device-os-update";
import { renderHook } from "tests/testSetup";
import { useResolveOsUpdates } from "./index";

const dmk = { listConnectedDevices: jest.fn() };

jest.mock("@ledgerhq/live-dmk-desktop", () => ({
  ...jest.requireActual("@ledgerhq/live-dmk-desktop"),
  useDeviceManagementKit: () => dmk,
}));

jest.mock("@features/platform-device-os-update", () => ({
  ...jest.requireActual("@features/platform-device-os-update"),
  useResolveOsUpdates: jest.fn(() => true),
}));

const mockedUseResolveDeviceOsUpdates = jest.mocked(useResolveDeviceOsUpdates);
const deviceInfo = { version: "1.4.0", isBootloader: false } as DeviceInfo;

describe("useResolveOsUpdates", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("resolves the update path of the device as a wired DMK device", () => {
    const device = { deviceId: "device-id", modelId: DeviceModelId.europa, wired: false };

    const { result } = renderHook(() =>
      useResolveOsUpdates({ enabled: true, ready: true, device, deviceInfo }),
    );

    expect(result.current).toBe(true);
    expect(mockedUseResolveDeviceOsUpdates).toHaveBeenCalledWith(
      expect.objectContaining({
        enabled: true,
        ready: true,
        dmk,
        device: { modelId: DmkDeviceModelId.FLEX, wired: true },
        deviceInfo,
      }),
    );
  });

  it("resolves no device when none is connected", () => {
    renderHook(() =>
      useResolveOsUpdates({ enabled: true, ready: false, device: null, deviceInfo: null }),
    );

    expect(mockedUseResolveDeviceOsUpdates).toHaveBeenCalledWith(
      expect.objectContaining({ device: undefined, deviceInfo: null }),
    );
  });
});
