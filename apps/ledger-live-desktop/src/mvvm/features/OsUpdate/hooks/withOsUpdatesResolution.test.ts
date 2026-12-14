// oxlint-disable typescript/consistent-type-assertions
import { DeviceModelId } from "@ledgerhq/types-devices";
import type { ManagerState } from "@ledgerhq/live-common/hw/actions/manager";
import { renderHook, withFlagOverrides } from "tests/testSetup";
import { withOsUpdatesResolution } from "./withOsUpdatesResolution";

const mockUseResolveOsUpdates = jest.fn();

jest.mock("@features/platform-device-os-update", () => ({
  useResolveOsUpdates: (params: unknown) => mockUseResolveOsUpdates(params),
}));

jest.mock("@ledgerhq/live-dmk-desktop", () => ({
  ...jest.requireActual("@ledgerhq/live-dmk-desktop"),
  useDeviceManagementKit: () => ({}),
}));

const device = { deviceId: "d", modelId: DeviceModelId.stax, wired: true };
const deviceInfo = { version: "1.8.0", isBootloader: false };

function setup(enabled: boolean, state: Partial<ManagerState> = {}) {
  const base = { isLoading: false, isLocked: false, device, deviceInfo, ...state };
  const action = withOsUpdatesResolution({
    useHook: () => base as ManagerState,
    mapResult: () => null,
  });
  return renderHook(() => action.useHook(device, null), {
    initialState: withFlagOverrides({ ldmkOsUpdates: { enabled } }),
  });
}

describe("withOsUpdatesResolution", () => {
  beforeEach(() => mockUseResolveOsUpdates.mockReset().mockReturnValue(false));

  it("resolves once the device info is known, with the DMK model of the device", () => {
    setup(true);

    expect(mockUseResolveOsUpdates).toHaveBeenCalledWith(
      expect.objectContaining({
        enabled: true,
        ready: true,
        device: { modelId: "stax", wired: true },
        deviceInfo,
      }),
    );
  });

  it("resolves over USB even when the desktop device is not flagged as wired", () => {
    setup(true, { device: { ...device, wired: false } });

    expect(mockUseResolveOsUpdates).toHaveBeenCalledWith(
      expect.objectContaining({ device: { modelId: "stax", wired: true } }),
    );
  });

  it("is not ready while the device is locked, loading or in error", () => {
    setup(true, { isLocked: true });
    setup(true, { isLoading: true });
    setup(true, { error: new Error("boom") });

    expect(mockUseResolveOsUpdates.mock.calls.map(([p]) => p.ready)).toEqual([false, false, false]);
  });

  it("stays loading while the path is being resolved", () => {
    mockUseResolveOsUpdates.mockReturnValue(true);

    expect(setup(true).result.current.isLoading).toBe(true);
  });

  it("is disabled without the ldmkOsUpdates flag", () => {
    setup(false);

    expect(mockUseResolveOsUpdates).toHaveBeenCalledWith(
      expect.objectContaining({ enabled: false }),
    );
  });
});
