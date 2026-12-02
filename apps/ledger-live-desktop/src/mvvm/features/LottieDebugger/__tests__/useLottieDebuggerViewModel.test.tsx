import { getDeviceModel } from "@ledgerhq/devices";
import { DeviceModelId } from "@ledgerhq/types-devices";
import { getDeviceAnimation } from "~/renderer/components/DeviceAction/animations";
import { act, renderHook } from "tests/testSetup";
import { LOTTIE_ANIMATION_KEYS, LOTTIE_DEVICE_MODEL_IDS } from "../const";
import { useLottieDebuggerViewModel } from "../useLottieDebuggerViewModel";

describe("useLottieDebuggerViewModel", () => {
  it("starts on the Stax enterPinCode animation", () => {
    const { result } = renderHook(() => useLottieDebuggerViewModel());

    expect(result.current.modelId).toBe(DeviceModelId.stax);
    expect(result.current.animationKey).toBe("enterPinCode");
    expect(result.current.summary).toBe(
      `Showing 'enterPinCode' for ${getDeviceModel(DeviceModelId.stax).productName}`,
    );
  });

  it("offers every device model and every animation key once", () => {
    const { result } = renderHook(() => useLottieDebuggerViewModel());

    expect(result.current.modelItems.map(({ value }) => value)).toEqual(LOTTIE_DEVICE_MODEL_IDS);
    expect(result.current.animationItems.map(({ value }) => value)).toEqual(LOTTIE_ANIMATION_KEYS);
  });

  it("follows the selected model and key", () => {
    const { result } = renderHook(() => useLottieDebuggerViewModel());

    act(() => result.current.onSelectModel(DeviceModelId.nanoX));
    act(() => result.current.onSelectAnimationKey("quitApp"));

    expect(result.current.summary).toBe(
      `Showing 'quitApp' for ${getDeviceModel(DeviceModelId.nanoX).productName}`,
    );
    expect(result.current.lightAnimation).toBe(
      getDeviceAnimation(DeviceModelId.nanoX, "light", "quitApp"),
    );
    expect(result.current.darkAnimation).toBe(
      getDeviceAnimation(DeviceModelId.nanoX, "dark", "quitApp"),
    );
  });

  it("ignores a value that is not a known model or key, and a cleared selection", () => {
    const { result } = renderHook(() => useLottieDebuggerViewModel());

    act(() => result.current.onSelectModel("blue"));
    act(() => result.current.onSelectModel(null));
    act(() => result.current.onSelectAnimationKey("pinCode"));
    act(() => result.current.onSelectAnimationKey(null));

    expect(result.current.modelId).toBe(DeviceModelId.stax);
    expect(result.current.animationKey).toBe("enterPinCode");
  });

  it("tells which keys show the same animation as an earlier key", () => {
    const { result } = renderHook(() => useLottieDebuggerViewModel());
    const description = (key: string) =>
      result.current.animationItems.find(({ value }) => value === key)?.description;

    expect(description("plugAndPinCode")).toBeUndefined();
    expect(description("enterPinCode")).toBe("Same animation as plugAndPinCode");
    expect(description("quitApp")).toBeUndefined();
    expect(description("sign")).toBe("Same animation as quitApp");
  });
});
