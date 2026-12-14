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

  it("should show the info card of the picked stage", () => {
    const { result } = renderViewModel();

    act(() => result.current.onMachineStateChange("deviceSetup.setupChoice"));

    expect(result.current.setup?.stage.infoCard).toBe("setupChoice");
  });

  it("should hide the Recovery Key cards when the device does not support it", () => {
    const { result } = renderViewModel();
    act(() => result.current.onMachineStateChange("deviceSetup.backupRecoveryKey"));
    expect(result.current.setup?.stage.infoCard).toBe("recoveryKey");

    act(() => result.current.onRecoveryKeySupportChange("off"));

    expect(result.current.setup?.reportsRecoveryKey).toBe(false);
    expect(result.current.setup?.stage.infoCard).toBeUndefined();
  });

  it("should suspend the sheets while another dialog is on top", () => {
    const { result } = renderViewModel();
    expect(result.current.setup?.suspendSheets).toBe(false);

    act(() => result.current.onDialogOnTopChange("on"));

    expect(result.current.setup?.suspendSheets).toBe(true);
  });

  it("should send no check props until a genuine check state is picked", () => {
    const { result } = renderViewModel();
    expect(result.current.setup?.checks).toBeNull();

    act(() => result.current.onCheckChange("checking"));

    expect(result.current.setup?.checks?.state).toBe("checking");
  });

  it("should open the error of the picked check state", () => {
    const { result } = renderViewModel();

    act(() => result.current.onCheckChange("network"));

    expect(result.current.setup?.checks?.error).toEqual({ kind: "network" });
  });

  it("should clear the check when its dialog is closed and restart it from Retry", () => {
    const { result } = renderViewModel();
    act(() => result.current.onCheckChange("unknown"));

    act(() => result.current.setup?.checks?.onRetry());

    expect(result.current.setup?.checks?.state).toBe("checking");
    expect(result.current.setup?.checks?.error).toBeNull();

    act(() => result.current.onCheckChange("unknown"));
    act(() => result.current.setup?.checks?.onCloseSheet());

    expect(result.current.setup?.checks).toBeNull();
  });

  it("should go from the intro karaoke to the Setup screen when the intro starts the setup", () => {
    const { result } = renderViewModel();
    act(() => result.current.onScreenChange("intro"));
    expect(result.current.screen).toBe("intro");

    act(() => result.current.intro.onFinish());

    expect(result.current.screen).toBe("setup");
  });

  it("should give the intro the counterfeit warning, hidden by a dialog on top", () => {
    const { result } = renderViewModel();
    expect(result.current.intro).toMatchObject({
      deviceModelId: DeviceModelId.STAX,
      counterfeitWarningEnabled: true,
      suspendSheets: false,
    });

    act(() => result.current.onCounterfeitWarningChange("off"));
    act(() => result.current.onDialogOnTopChange("on"));

    expect(result.current.intro).toMatchObject({
      counterfeitWarningEnabled: false,
      suspendSheets: true,
    });
  });
});
