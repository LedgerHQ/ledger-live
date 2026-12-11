import { act, renderHook, waitFor } from "tests/testSetup";
import type { Result } from "@ledgerhq/live-common/hw/actions/manager";
import { DeviceNotOnboarded } from "@ledgerhq/live-common/errors";
import { useFirmwareRecoveryViewModel } from "./useFirmwareRecoveryViewModel";

const mockNavigate = jest.fn();
let mockHistoryIndex = 1;
jest.mock("react-router", () => {
  const react = jest.requireActual("react");
  return {
    ...jest.requireActual("react-router"),
    useNavigate: () => mockNavigate,
    UNSAFE_NavigationContext: react.createContext({
      navigator: {
        get index() {
          return mockHistoryIndex;
        },
      },
    }),
  };
});

const mockGetLatestFirmware = jest.fn();
jest.mock("@ledgerhq/live-common/device/use-cases/getLatestFirmwareForDeviceUseCase", () => ({
  getLatestFirmwareForDeviceUseCase: (info: unknown) => mockGetLatestFirmware(info),
}));

const mockGetDeviceInfo = jest.fn();
jest.mock("@ledgerhq/live-common/hw/getDeviceInfo", () => ({
  __esModule: true,
  default: (transport: unknown) => mockGetDeviceInfo(transport),
}));
jest.mock("@ledgerhq/live-common/hw/deviceAccess", () => ({
  withDevice: () => (job: (transport: unknown) => unknown) => job({}),
}));

jest.mock("~/renderer/hooks/useConnectAppAction", () => ({
  useConnectManagerAction: () => ({ useHook: jest.fn(), mapResult: jest.fn() }),
}));

const resultWith = (deviceInfo: { isOSU: boolean }) =>
  ({ device: { deviceId: "" }, deviceInfo, result: null }) as unknown as Result;

describe("useFirmwareRecoveryViewModel", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockGetLatestFirmware.mockResolvedValue({ final: {} });
    mockHistoryIndex = 1;
  });

  it("keeps recovering while the device is in OSU mode", () => {
    const { result } = renderHook(() => useFirmwareRecoveryViewModel());

    act(() => result.current.onResult(resultWith({ isOSU: true })));

    expect(result.current.recovery).not.toBeNull();
    expect(mockNavigate).not.toHaveBeenCalled();
  });

  describe("when the connected device is not in OSU mode", () => {
    const connectNormal = (freshInfo: Promise<unknown>) => {
      mockGetDeviceInfo.mockReturnValue(freshInfo);
      const view = renderHook(() => useFirmwareRecoveryViewModel());
      act(() => view.result.current.onResult(resultWith({ isOSU: false })));
      return view;
    };

    it("returns to the funnel once fresh device info shows a normal device", async () => {
      const { result } = connectNormal(Promise.resolve({ isOSU: false, isBootloader: false }));

      await waitFor(() => expect(mockNavigate).toHaveBeenCalledWith(-1));
      expect(result.current.recovery).toBeNull();
    });

    it("keeps recovering when fresh device info shows OSU mode after a bootloader repair", async () => {
      const { result } = connectNormal(Promise.resolve({ isOSU: true, isBootloader: false }));

      await waitFor(() => expect(result.current.recovery?.deviceInfo.isOSU).toBe(true));
      expect(mockNavigate).not.toHaveBeenCalled();
    });

    it("reconnects when fresh device info still shows the bootloader", async () => {
      const { result } = connectNormal(Promise.resolve({ isOSU: false, isBootloader: true }));

      await waitFor(() => expect(result.current.connectionKey).toBe(1));
      expect(mockNavigate).not.toHaveBeenCalled();
    });

    it("reconnects when the device info cannot be read", async () => {
      const { result } = connectNormal(Promise.reject(new Error("rebooting")));

      await waitFor(() => expect(result.current.connectionKey).toBe(1));
      expect(mockNavigate).not.toHaveBeenCalled();
    });
  });

  it("returns to the funnel when the update ends", () => {
    const { result } = renderHook(() => useFirmwareRecoveryViewModel());

    act(() => result.current.onRecoveryEnd());

    expect(mockNavigate).toHaveBeenCalledWith(-1);
  });

  it("returns to the funnel when the device is no longer in recovery and not onboarded", () => {
    const { result } = renderHook(() => useFirmwareRecoveryViewModel());

    act(() => result.current.onError(new DeviceNotOnboarded()));

    expect(mockNavigate).toHaveBeenCalledWith(-1);
  });

  it("leaves unrelated errors on screen", () => {
    const { result } = renderHook(() => useFirmwareRecoveryViewModel());

    act(() => result.current.onError(new Error("unrelated")));

    expect(mockNavigate).not.toHaveBeenCalled();
  });

  it("navigates once when the update is cancelled after a reconnection", () => {
    const { result } = renderHook(() => useFirmwareRecoveryViewModel());

    act(() => {
      result.current.onRecoveryEnd();
      result.current.onRecoveryEnd();
    });

    expect(mockNavigate).toHaveBeenCalledTimes(1);
  });

  describe("firmware lookup", () => {
    const recover = () => {
      const view = renderHook(() => useFirmwareRecoveryViewModel());
      act(() => view.result.current.onResult(resultWith({ isOSU: true })));
      return view;
    };

    it("loads the latest firmware for the recovering device", async () => {
      const { result } = recover();

      await waitFor(() => expect(result.current.firmware).toEqual({ final: {} }));
      expect(result.current.firmwareError).toBeNull();
    });

    it("keeps a lookup failure until it is retried, then looks again", async () => {
      mockGetLatestFirmware.mockRejectedValueOnce(new Error("offline"));
      const { result } = recover();
      await waitFor(() => expect(result.current.firmwareError).toEqual(new Error("offline")));

      act(() => result.current.onRetryFirmware());

      expect(result.current.firmwareError).toBeNull();
      await waitFor(() => expect(result.current.firmware).toEqual({ final: {} }));
      expect(mockGetLatestFirmware).toHaveBeenCalledTimes(2);
    });

    it("reports a missing firmware as a lookup failure", async () => {
      mockGetLatestFirmware.mockResolvedValue(null);
      const { result } = recover();

      await waitFor(() => expect(result.current.firmwareError).not.toBeNull());
    });
  });

  it("does not navigate when the screen unmounts before the device info is read", async () => {
    let resolveInfo: (info: unknown) => void = () => undefined;
    mockGetDeviceInfo.mockReturnValue(new Promise(resolve => (resolveInfo = resolve)));
    const { result, unmount } = renderHook(() => useFirmwareRecoveryViewModel());
    act(() => result.current.onResult(resultWith({ isOSU: false })));

    unmount();
    await act(async () => resolveInfo({ isOSU: false, isBootloader: false }));

    expect(mockNavigate).not.toHaveBeenCalled();
  });

  it("falls back to the device selection without a previous screen", () => {
    mockHistoryIndex = 0;
    const { result } = renderHook(() => useFirmwareRecoveryViewModel());

    act(() => result.current.onRecoveryEnd());

    expect(mockNavigate).toHaveBeenCalledWith("/onboarding/select-device");
  });
});
