import type { DeviceOnboardingContext } from "@features/platform-device-onboarding";
import { act, renderHook } from "tests/testSetup";
import { useDeviceOnboardingRunHost } from "LLD/features/DeviceOnboarding/hooks/useDeviceOnboardingRunHost";
import { useDeviceOnboardingQaToolAdapter } from "./useDeviceOnboardingQaToolAdapter";

jest.mock("@ledgerhq/live-dmk-desktop", () => ({
  getDeviceManagementKit: () => ({}),
}));

jest.mock("LLD/features/DeviceOnboarding/hooks/useDeviceOnboardingRunHost", () => ({
  useDeviceOnboardingRunHost: jest.fn(),
}));

const mockNavigate = jest.fn();
let mockHistoryIndex = 0;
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

// An unseeded device: the real exit classifier decides where it goes.
const unseededContext = { isOnboarded: false } as DeviceOnboardingContext;

describe("useDeviceOnboardingQaToolAdapter", () => {
  beforeEach(() => {
    mockNavigate.mockClear();
    mockHistoryIndex = 1;
  });

  it("runs the desktop wiring around the run through the run host", () => {
    const { result } = renderHook(() => useDeviceOnboardingQaToolAdapter());

    expect(result.current.useRunHost).toBe(useDeviceOnboardingRunHost);
  });

  describe("funnel exits", () => {
    function renderExitHandler(applyExits: boolean) {
      const { result: port } = renderHook(() => useDeviceOnboardingQaToolAdapter());
      const onExit = jest.fn();
      const { result: leave } = renderHook(() =>
        port.current.useExitHandler({
          applyExits,
          wasReadOnlyAtEntry: true,
          runDevice: null,
          onExit,
        }),
      );
      return { onExit, leave: leave.current };
    }

    it("should send an unseeded device that exits as legacyFallback to the legacy onboarding", () => {
      const { onExit, leave } = renderExitHandler(true);

      act(() => leave("legacyFallback", unseededContext));

      expect(onExit).toHaveBeenCalledWith("legacyFallback", unseededContext);
      expect(mockNavigate).toHaveBeenCalledWith("/onboarding/select-device", { state: undefined });
      expect(mockNavigate).not.toHaveBeenCalledWith(-1);
    });

    it("should only report the exit while Apply exits is off", () => {
      const { onExit, leave } = renderExitHandler(false);

      act(() => leave("legacyFallback", unseededContext));

      expect(onExit).toHaveBeenCalledWith("legacyFallback", unseededContext);
      expect(mockNavigate).not.toHaveBeenCalled();
    });
  });
});
