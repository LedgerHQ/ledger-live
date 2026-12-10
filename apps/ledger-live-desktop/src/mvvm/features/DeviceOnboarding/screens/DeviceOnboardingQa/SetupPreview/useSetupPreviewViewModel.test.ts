import { act, renderHook } from "@testing-library/react";
import { DeviceModelId } from "@ledgerhq/device-management-kit";
import { useSetupPreviewViewModel } from "./useSetupPreviewViewModel";

function renderViewModel() {
  return renderHook(() => useSetupPreviewViewModel({ onClose: jest.fn() }));
}

const stateValues = (result: ReturnType<typeof renderViewModel>["result"]) =>
  result.current.machineStates.map(({ value }) => value);

describe("useSetupPreviewViewModel", () => {
  it("should count five stages for a Stax and four for a Nano X", () => {
    const { result } = renderViewModel();
    expect(result.current.setup?.stage.total).toBe(5);

    act(() => result.current.onModelChange(DeviceModelId.NANO_X));

    expect(result.current.setup?.stage.total).toBe(4);
  });

  it("should follow the picked machine state", () => {
    const { result } = renderViewModel();

    act(() => result.current.onMachineStateChange("deviceSetup.pin"));

    expect(result.current.setup?.stage.kind).toBe("pin");
  });

  it("should offer the device name state to a Stax only", () => {
    const { result } = renderViewModel();
    expect(stateValues(result)).toContain("deviceSetup.naming");

    act(() => result.current.onModelChange(DeviceModelId.NANO_X));

    expect(stateValues(result)).not.toContain("deviceSetup.naming");
  });

  it("should fall back to another state when the picked one does not exist on the new model", () => {
    const { result } = renderViewModel();
    act(() => result.current.onMachineStateChange("deviceSetup.naming"));

    act(() => result.current.onModelChange(DeviceModelId.NANO_X));

    expect(result.current.setup).not.toBeNull();
    expect(stateValues(result)).toContain(result.current.machineState);
  });
});
