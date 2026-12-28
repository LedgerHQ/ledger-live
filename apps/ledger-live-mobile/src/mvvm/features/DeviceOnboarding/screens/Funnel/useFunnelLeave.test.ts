import { act, renderHook } from "@testing-library/react-native";
import type { NavigationProp, ParamListBase } from "@react-navigation/native";
import { awaitingSessionAfterFirmwareUpdateState } from "@features/flow-device-onboarding";
import type { DeviceOnboardingSession } from "LLM/features/DeviceOnboarding/hooks/useDeviceOnboarding";
import { resetToPortfolio } from "LLM/features/DeviceOnboarding/utils/exitActions";
import { useFunnelLeave } from "./useFunnelLeave";

jest.mock("LLM/features/DeviceOnboarding/utils/exitActions", () => ({
  resetToPortfolio: jest.fn(),
}));

function makeNavigation() {
  return {
    goBack: jest.fn(),
    addListener: jest.fn(() => jest.fn()),
  } as unknown as NavigationProp<ParamListBase>;
}

function makeOnboarding(overrides: Partial<DeviceOnboardingSession> = {}): DeviceOnboardingSession {
  return {
    status: "running",
    state: "readingState",
    send: jest.fn(() => true),
    reset: jest.fn(),
    abortFirmwareReconnect: jest.fn(),
    ...overrides,
  } as unknown as DeviceOnboardingSession;
}

describe("useFunnelLeave", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("sends QUIT and does not navigate back when the machine accepts it in a connecting or failed state", () => {
    const navigation = makeNavigation();
    const onboarding = makeOnboarding({
      status: "connecting",
      state: "readingState",
      error: "connection failed",
      send: jest.fn(() => true),
    });
    const trackAbort = jest.fn();

    const { result } = renderHook(() =>
      useFunnelLeave({
        navigation,
        onboarding,
        trackAbort,
        confirmsQuit: false,
        unseeded: false,
        seedPath: null,
        dismissRestore: jest.fn(() => false),
        closeFirmwareHandover: jest.fn(),
      }),
    );

    act(() => result.current.quitOrLeave());

    expect(onboarding.send).toHaveBeenCalledWith({ type: "QUIT" });
    expect(navigation.goBack).not.toHaveBeenCalled();
    expect(onboarding.reset).not.toHaveBeenCalled();
    expect(result.current.allowLeave.current).toBe(false);
  });

  it("falls back to leaving the funnel when the machine rejects QUIT", () => {
    const navigation = makeNavigation();
    const onboarding = makeOnboarding({
      status: "running",
      state: "readingState",
      send: jest.fn(() => false),
    });
    const trackAbort = jest.fn();

    const { result } = renderHook(() =>
      useFunnelLeave({
        navigation,
        onboarding,
        trackAbort,
        confirmsQuit: false,
        unseeded: false,
        seedPath: null,
        dismissRestore: jest.fn(() => false),
        closeFirmwareHandover: jest.fn(),
      }),
    );

    act(() => result.current.quitOrLeave());

    expect(onboarding.send).toHaveBeenCalledWith({ type: "QUIT" });
    expect(result.current.allowLeave.current).toBe(true);
    expect(trackAbort).toHaveBeenCalledTimes(1);
    expect(onboarding.reset).toHaveBeenCalledTimes(1);
    expect(navigation.goBack).toHaveBeenCalledTimes(1);
  });

  it("leaves directly without sending QUIT when there is no live device", () => {
    const navigation = makeNavigation();
    const onboarding = makeOnboarding({
      status: "running",
      state: "readingState",
      liveDevice: null,
      send: jest.fn(() => true),
    });

    const { result } = renderHook(() =>
      useFunnelLeave({
        navigation,
        onboarding,
        trackAbort: jest.fn(),
        confirmsQuit: false,
        unseeded: false,
        seedPath: null,
        dismissRestore: jest.fn(() => false),
        closeFirmwareHandover: jest.fn(),
      }),
    );

    act(() => result.current.quitOrLeave());

    expect(onboarding.send).not.toHaveBeenCalled();
    expect(onboarding.reset).toHaveBeenCalledTimes(1);
    expect(navigation.goBack).toHaveBeenCalledTimes(1);
  });

  it("keeps sending QUIT while the device reboots after a firmware update", () => {
    const navigation = makeNavigation();
    const onboarding = makeOnboarding({
      status: "running",
      state: awaitingSessionAfterFirmwareUpdateState,
      liveDevice: null,
      send: jest.fn(() => true),
    });

    const { result } = renderHook(() =>
      useFunnelLeave({
        navigation,
        onboarding,
        trackAbort: jest.fn(),
        confirmsQuit: false,
        unseeded: false,
        seedPath: null,
        dismissRestore: jest.fn(() => false),
        closeFirmwareHandover: jest.fn(),
      }),
    );

    act(() => result.current.quitOrLeave());

    expect(onboarding.send).toHaveBeenCalledWith({ type: "QUIT" });
    expect(navigation.goBack).not.toHaveBeenCalled();
  });

  it("resets to portfolio without sending QUIT when state is done", () => {
    const navigation = makeNavigation();
    const onboarding = makeOnboarding({
      status: "exited",
      state: "done",
      send: jest.fn(() => true),
    });

    const { result } = renderHook(() =>
      useFunnelLeave({
        navigation,
        onboarding,
        trackAbort: jest.fn(),
        confirmsQuit: true,
        unseeded: true,
        seedPath: null,
        dismissRestore: jest.fn(() => false),
        closeFirmwareHandover: jest.fn(),
      }),
    );

    act(() => result.current.requestQuit());
    act(() => result.current.leaveWithoutSaving());

    expect(onboarding.send).not.toHaveBeenCalled();
    expect(result.current.allowLeave.current).toBe(true);
    expect(resetToPortfolio).toHaveBeenCalledWith(navigation);
  });
});
