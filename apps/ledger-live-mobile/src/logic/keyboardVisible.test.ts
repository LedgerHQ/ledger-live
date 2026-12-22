import { act, renderHook } from "@tests/test-renderer";
import { Keyboard, type KeyboardEvent } from "react-native";
import { resolveKeyboardBottomOffset, useKeyboardVisible } from "./keyboardVisible";

describe("resolveKeyboardBottomOffset", () => {
  it("should add the iOS gap when the keyboard is visible", () => {
    expect(
      resolveKeyboardBottomOffset({
        isKeyboardVisible: true,
        keyboardHeight: 300,
        platform: "ios",
      }),
    ).toBe(332);
  });

  it("should use the keyboard height without a gap on Android", () => {
    expect(
      resolveKeyboardBottomOffset({
        isKeyboardVisible: true,
        keyboardHeight: 300,
        platform: "android",
      }),
    ).toBe(300);
  });

  it("should reserve nothing when the keyboard is hidden", () => {
    expect(
      resolveKeyboardBottomOffset({
        isKeyboardVisible: false,
        keyboardHeight: 300,
        platform: "android",
      }),
    ).toBe(0);
  });
});

describe("useKeyboardVisible", () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("starts from the keyboard that is already up", () => {
    jest.spyOn(Keyboard, "isVisible").mockReturnValue(true);
    jest
      .spyOn(Keyboard, "metrics")
      .mockReturnValue({ screenX: 0, screenY: 500, width: 400, height: 300 });

    const { result } = renderHook(() => useKeyboardVisible());

    expect(result.current).toEqual({ isKeyboardVisible: true, keyboardHeight: 300 });
  });

  it("starts visible with no height until the keyboard reports its metrics", () => {
    jest.spyOn(Keyboard, "isVisible").mockReturnValue(true);
    jest.spyOn(Keyboard, "metrics").mockReturnValue(undefined);

    const { result } = renderHook(() => useKeyboardVisible());

    expect(result.current).toEqual({ isKeyboardVisible: true, keyboardHeight: 0 });
  });

  it("starts hidden when no keyboard is up", () => {
    jest.spyOn(Keyboard, "isVisible").mockReturnValue(false);
    jest.spyOn(Keyboard, "metrics").mockReturnValue(undefined);

    const { result } = renderHook(() => useKeyboardVisible());

    expect(result.current).toEqual({ isKeyboardVisible: false, keyboardHeight: 0 });
  });

  it("should synchronize with keyboard will events when requested", () => {
    const listeners = new Map<string, (event: KeyboardEvent) => void>();
    const removeShowListener = jest.fn();
    const removeHideListener = jest.fn();
    const addListener = jest
      .spyOn(Keyboard, "addListener")
      .mockImplementation((event, listener) => {
        listeners.set(event, listener);
        return {
          remove: event === "keyboardWillShow" ? removeShowListener : removeHideListener,
        } as unknown as ReturnType<typeof Keyboard.addListener>;
      });
    const { result, unmount } = renderHook(() => useKeyboardVisible({ eventTiming: "will" }));

    act(() => {
      listeners.get("keyboardWillShow")?.({ endCoordinates: { height: 320 } } as KeyboardEvent);
    });

    expect(result.current).toEqual({ isKeyboardVisible: true, keyboardHeight: 320 });

    act(() => {
      listeners.get("keyboardWillHide")?.({} as KeyboardEvent);
    });

    expect(result.current).toEqual({ isKeyboardVisible: false, keyboardHeight: 0 });

    unmount();

    expect(removeShowListener).toHaveBeenCalledTimes(1);
    expect(removeHideListener).toHaveBeenCalledTimes(1);
    expect(addListener).toHaveBeenCalledWith("keyboardWillShow", expect.any(Function));
    expect(addListener).toHaveBeenCalledWith("keyboardWillHide", expect.any(Function));
    addListener.mockRestore();
  });
});
