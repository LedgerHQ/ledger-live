import { DeviceModelId as DmkDeviceModelId } from "@ledgerhq/device-management-kit";
import { DeviceModelId } from "@ledgerhq/types-devices";
import { act, renderHook } from "tests/testSetup";
import { openURL } from "~/renderer/linking";
import { deviceBackupStorage } from "../storage/deviceBackupStorage";
import { useOsUpdatePortsAdapter } from "./useOsUpdatePortsAdapter";

const mockDmk = { listConnectedDevices: jest.fn() };

jest.mock("@ledgerhq/live-dmk-desktop", () => ({
  ...jest.requireActual("@ledgerhq/live-dmk-desktop"),
  useDeviceManagementKit: () => mockDmk,
}));

jest.mock("~/renderer/linking", () => ({ openURL: jest.fn() }));

const lastSeenFlex = {
  settings: {
    lastSeenDevice: { modelId: DeviceModelId.europa, deviceInfo: { version: "1.4.0" } },
  },
};

describe("useOsUpdatePortsAdapter", () => {
  it("gives the app DMK and backup storage", () => {
    const { result } = renderHook(() => useOsUpdatePortsAdapter());

    expect(result.current.dmk).toBe(mockDmk);
    expect(result.current.backupStorage).toBe(deviceBackupStorage);
  });

  it("gives the OS version last seen on a device of the same model, matched across model ids", () => {
    const { result } = renderHook(() => useOsUpdatePortsAdapter(), {
      initialState: lastSeenFlex,
    });

    expect(result.current.getLastSeenOsVersion(DmkDeviceModelId.FLEX)).toBe("1.4.0");
    expect(result.current.getLastSeenOsVersion(DmkDeviceModelId.STAX)).toBeUndefined();
  });

  it("opens Ledger support", () => {
    const { result } = renderHook(() => useOsUpdatePortsAdapter());

    act(() => result.current.openSupport());

    expect(openURL).toHaveBeenCalledWith(
      expect.stringContaining("support.ledger.com"),
      expect.any(String),
    );
  });
});
