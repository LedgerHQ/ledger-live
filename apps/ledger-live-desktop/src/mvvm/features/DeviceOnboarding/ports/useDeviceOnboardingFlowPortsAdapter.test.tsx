import { renderHook, withFlagOverrides } from "tests/testSetup";
import { useDeviceOnboardingFlowPortsAdapter } from "./useDeviceOnboardingFlowPortsAdapter";

function renderPorts(counterfeitWarning: boolean) {
  return renderHook(() => useDeviceOnboardingFlowPortsAdapter(), {
    initialState: withFlagOverrides({
      lwdOnboardingCounterfeitWarning: { enabled: counterfeitWarning },
    }),
  });
}

describe("useDeviceOnboardingFlowPortsAdapter", () => {
  it("shows the counterfeit warning when the desktop flag is on", () => {
    expect(renderPorts(true).result.current.counterfeitWarningEnabled).toBe(true);
  });

  it("skips the counterfeit warning when the desktop flag is off", () => {
    expect(renderPorts(false).result.current.counterfeitWarningEnabled).toBe(false);
  });
});
