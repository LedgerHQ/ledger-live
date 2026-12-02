import {
  useDeviceOnboardingRun,
  type DeviceOnboardingLeave,
  type DeviceOnboardingStatus,
} from "@features/platform-device-onboarding";
import { act, renderHook } from "tests/testSetup";
import { useDeviceOnboardingQaViewModel } from "./useDeviceOnboardingQaViewModel";

const mockNavigate = jest.fn();

jest.mock("react-router", () => ({
  ...jest.requireActual("react-router"),
  useNavigate: () => mockNavigate,
}));

jest.mock("@ledgerhq/live-dmk-desktop", () => ({
  DeviceManagementKitTransport: {
    open: () => new Promise(() => undefined),
  },
  connectDevice: () => ({ subscribe: () => ({ unsubscribe: () => undefined }) }),
  getDeviceManagementKit: () => ({}),
  webHidTransportIdentifier: "web-hid",
}));

jest.mock("@features/platform-device-onboarding", () => ({
  ...jest.requireActual("@features/platform-device-onboarding"),
  useDeviceOnboardingRun: jest.fn(),
}));

const mockRun = {
  connect: jest.fn(),
  reset: jest.fn(),
  send: jest.fn(),
  actorRef: { current: null as object | null },
  status: "idle" as DeviceOnboardingStatus,
};

let lastRunInput: { leaveOnboarding: DeviceOnboardingLeave; flags: unknown } | undefined;

beforeEach(() => {
  jest.clearAllMocks();
  mockRun.status = "idle";
  mockRun.actorRef.current = null;
  lastRunInput = undefined;
  jest.mocked(useDeviceOnboardingRun).mockImplementation(input => {
    lastRunInput = input as typeof lastRunInput;
    return mockRun as unknown as ReturnType<typeof useDeviceOnboardingRun>;
  });
});

describe("useDeviceOnboardingQaViewModel", () => {
  it("should connect straight away when the funnel starts from idle", () => {
    const { result } = renderHook(() => useDeviceOnboardingQaViewModel());

    act(() => result.current.onStart());

    expect(mockRun.connect).toHaveBeenCalledTimes(1);
    expect(result.current.funnel).toEqual({ wasReadOnlyAtEntry: true });
  });

  it("should reset an exited run and connect once it is idle again", () => {
    mockRun.status = "exited";
    const { result, rerender } = renderHook(() => useDeviceOnboardingQaViewModel());

    act(() => result.current.onStart());

    expect(mockRun.reset).toHaveBeenCalledTimes(1);
    expect(mockRun.connect).not.toHaveBeenCalled();

    mockRun.status = "idle";
    rerender();

    expect(mockRun.connect).toHaveBeenCalledTimes(1);
  });

  it("should send QUIT to a running funnel when it is closed", () => {
    mockRun.status = "running";
    mockRun.actorRef.current = {};
    const { result } = renderHook(() => useDeviceOnboardingQaViewModel());

    act(() => result.current.onStart());
    act(() => result.current.onCloseFunnel());

    expect(mockRun.send).toHaveBeenCalledWith({ type: "QUIT" });
    expect(mockRun.reset).not.toHaveBeenCalled();
  });

  it("should reset the run and return to the panel when it is closed before a device is connected", () => {
    mockRun.status = "connecting";
    const { result } = renderHook(() => useDeviceOnboardingQaViewModel());

    act(() => result.current.onStart());
    act(() => result.current.onCloseFunnel());

    expect(mockRun.reset).toHaveBeenCalledTimes(1);
    expect(result.current.funnel).toBeNull();
  });

  it("should record the exit and leave the funnel when the run leaves", () => {
    const { result } = renderHook(() => useDeviceOnboardingQaViewModel());
    act(() => result.current.onStart());

    act(() => {
      lastRunInput?.leaveOnboarding("userQuit", {
        deviceModelId: "nanoX",
        sessionId: "session-9",
      } as Parameters<DeviceOnboardingLeave>[1]);
    });

    expect(result.current.exit).toEqual({
      reason: "userQuit",
      deviceModelId: "nanoX",
      sessionId: "session-9",
    });
    expect(result.current.funnel).toBeNull();
  });

  it("should feed the machine inputs and the apply exits toggle", () => {
    const { result } = renderHook(() => useDeviceOnboardingQaViewModel());

    act(() => result.current.onToggleMachineInput("offerSync", true));
    act(() => result.current.onToggleApplyExits(true));

    expect(result.current.machineInputs.offerSync).toBe(true);
    expect(result.current.applyExits).toBe(true);
    expect(lastRunInput?.flags).toEqual(expect.objectContaining({ offerSync: true }));
  });

  it("should go back to the developer settings", () => {
    const { result } = renderHook(() => useDeviceOnboardingQaViewModel());

    act(() => result.current.onBack());

    expect(mockNavigate).toHaveBeenCalledWith("/settings/developer");
  });
});
