import { renderHook } from "tests/testSetup";
import { useDeviceOnboardingRunHost } from "LLD/hooks/useDeviceOnboardingRunHost";
import { useDeviceOnboardingQaToolAdapter } from "./useDeviceOnboardingQaToolAdapter";

jest.mock("@ledgerhq/live-dmk-desktop", () => ({
  getDeviceManagementKit: () => ({}),
}));

jest.mock("LLD/hooks/useDeviceOnboardingRunHost", () => ({
  useDeviceOnboardingRunHost: jest.fn(),
}));

describe("useDeviceOnboardingQaToolAdapter", () => {
  it("runs the desktop wiring around the run through the run host", () => {
    const { result } = renderHook(() => useDeviceOnboardingQaToolAdapter());

    expect(result.current.useRunHost).toBe(useDeviceOnboardingRunHost);
  });
});
