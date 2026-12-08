import { renderHook, act } from "@tests/test-renderer";
import type { NavigationProp, ParamListBase } from "@react-navigation/native";
import type { DeviceOnboardingSession } from "LLM/features/DeviceOnboarding/hooks/useDeviceOnboarding";
import { useFunnelLeave } from "./useFunnelLeave";

const resetToPortfolio = jest.fn();
jest.mock("LLM/features/DeviceOnboarding/utils/exitActions", () => ({
  resetToPortfolio: (...args: unknown[]) => resetToPortfolio(...args),
}));

function renderLeave(state: string) {
  const trackDone = jest.fn();
  const trackAbort = jest.fn();
  const navigation = {
    addListener: jest.fn(() => jest.fn()),
    goBack: jest.fn(),
  } as unknown as NavigationProp<ParamListBase>;
  const onboarding = {
    state,
    status: "idle",
    send: jest.fn(),
    reset: jest.fn(),
  } as unknown as DeviceOnboardingSession;
  const { result } = renderHook(() =>
    useFunnelLeave({
      navigation,
      onboarding,
      trackAbort,
      trackDone,
      confirmsQuit: true,
      unseeded: true,
      seedPath: null,
      dismissRestore: () => false,
      closeFirmwareHandover: jest.fn(),
    }),
  );
  return { result, trackDone, trackAbort };
}

describe("useFunnelLeave", () => {
  beforeEach(() => resetToPortfolio.mockClear());

  it("counts leaving from the finished setup as done", () => {
    const { result, trackDone } = renderLeave("done");
    act(() => result.current.leaveFinishedSetup());
    expect(trackDone).toHaveBeenCalledTimes(1);
    expect(resetToPortfolio).toHaveBeenCalledTimes(1);
  });

  it("counts leaving without saving from the done state as done", () => {
    const { result, trackDone } = renderLeave("done");
    act(() => result.current.leaveWithoutSaving());
    expect(trackDone).toHaveBeenCalledTimes(1);
    expect(resetToPortfolio).toHaveBeenCalledTimes(1);
  });

  it("counts leaving a finished new-seed setup as done, not aborted", () => {
    const { result, trackDone, trackAbort } = renderLeave("done");
    act(() => result.current.quitOrLeave());
    expect(trackDone).toHaveBeenCalledTimes(1);
    expect(trackAbort).not.toHaveBeenCalled();
  });

  it("counts leaving an unfinished setup as aborted", () => {
    const { result, trackDone, trackAbort } = renderLeave("checks.checksIdle");
    act(() => result.current.quitOrLeave());
    expect(trackAbort).toHaveBeenCalledTimes(1);
    expect(trackDone).not.toHaveBeenCalled();
  });
});
