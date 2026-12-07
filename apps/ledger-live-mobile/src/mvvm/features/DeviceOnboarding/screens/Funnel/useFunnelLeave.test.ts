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
  const navigation = {
    addListener: jest.fn(() => jest.fn()),
  } as unknown as NavigationProp<ParamListBase>;
  const onboarding = {
    state,
    status: "idle",
    send: jest.fn(),
  } as unknown as DeviceOnboardingSession;
  const { result } = renderHook(() =>
    useFunnelLeave({
      navigation,
      onboarding,
      trackAbort: jest.fn(),
      trackDone,
      confirmsQuit: true,
      unseeded: true,
      seedPath: null,
      dismissRestore: () => false,
      closeFirmwareHandover: jest.fn(),
    }),
  );
  return { result, trackDone };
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
});
