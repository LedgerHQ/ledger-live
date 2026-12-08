import { act, renderHook } from "tests/testSetup";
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

jest.mock("~/renderer/hooks/useConnectAppAction", () => ({
  useConnectManagerAction: () => ({ useHook: jest.fn(), mapResult: jest.fn() }),
}));

const resultWith = (deviceInfo: { isOSU: boolean }) =>
  ({ device: { deviceId: "" }, deviceInfo, result: null }) as unknown as Result;

describe("useFirmwareRecoveryViewModel", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockHistoryIndex = 1;
  });

  it("keeps recovering while the device is in OSU mode", () => {
    const { result } = renderHook(() => useFirmwareRecoveryViewModel());

    act(() => result.current.onResult(resultWith({ isOSU: true })));

    expect(result.current.recovery).not.toBeNull();
    expect(mockNavigate).not.toHaveBeenCalled();
  });

  it("returns to the funnel once the device is back to normal", () => {
    const { result } = renderHook(() => useFirmwareRecoveryViewModel());

    act(() => result.current.onResult(resultWith({ isOSU: false })));

    expect(result.current.recovery).toBeNull();
    expect(mockNavigate).toHaveBeenCalledWith(-1);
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

  it("keeps a firmware lookup failure until it is retried", () => {
    const { result } = renderHook(() => useFirmwareRecoveryViewModel());
    const attemptBefore = result.current.attempt;

    act(() => result.current.onFirmwareError(new Error("offline")));
    expect(result.current.firmwareError).toEqual(new Error("offline"));

    act(() => result.current.onRetryFirmware());
    expect(result.current.firmwareError).toBeNull();
    expect(result.current.attempt).toBe(attemptBefore + 1);
  });

  it("falls back to the device selection without a previous screen", () => {
    mockHistoryIndex = 0;
    const { result } = renderHook(() => useFirmwareRecoveryViewModel());

    act(() => result.current.onRecoveryEnd());

    expect(mockNavigate).toHaveBeenCalledWith("/onboarding/select-device");
  });
});
