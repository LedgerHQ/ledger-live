import { renderHook } from "@testing-library/react-native";
import { useDeviceOnboardingFlowPorts } from "./DeviceOnboardingFlowPortsProvider";

describe("useDeviceOnboardingFlowPorts", () => {
  it("should fail clearly when the app did not mount the ports", () => {
    jest.spyOn(console, "error").mockImplementation(() => undefined);

    expect(() => renderHook(() => useDeviceOnboardingFlowPorts())).toThrow(
      "useDeviceOnboardingFlowPorts must be used inside a DeviceOnboardingFlowPortsProvider",
    );
  });
});
