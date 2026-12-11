import {
  Keyboard,
  Platform,
  type KeyboardEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type ScrollView,
} from "react-native";
import { renderHook } from "@tests/test-renderer";
import { useScrollToTopOnIosKeyboard } from "./useScrollToTopOnIosKeyboard";

function scrolledTo(y: number) {
  return { nativeEvent: { contentOffset: { x: 0, y } } } as NativeSyntheticEvent<NativeScrollEvent>;
}

describe("useScrollToTopOnIosKeyboard", () => {
  const originalOS = Platform.OS;
  const listeners = new Map<string, (event: KeyboardEvent) => void>();
  const scrollTo = jest.fn();
  const scrollRef = { current: { scrollTo } as unknown as ScrollView };

  beforeEach(() => {
    listeners.clear();
    scrollTo.mockClear();
    jest.spyOn(Keyboard, "addListener").mockImplementation(((
      event: string,
      listener: (event: KeyboardEvent) => void,
    ) => {
      listeners.set(event, listener);
      return { remove: jest.fn() };
    }) as unknown as typeof Keyboard.addListener);
  });

  afterEach(() => {
    Platform.OS = originalOS;
    jest.restoreAllMocks();
  });

  function keyboard(event: "keyboardWillShow" | "keyboardDidShow" | "keyboardWillHide") {
    const listener = listeners.get(event);
    if (!listener) throw new Error(`no ${event} listener`);
    listener({} as KeyboardEvent);
  }

  it("should hold the sheet at the top while the iOS keyboard rises", () => {
    Platform.OS = "ios";
    const { result } = renderHook(() => useScrollToTopOnIosKeyboard(scrollRef));

    keyboard("keyboardWillShow");
    result.current?.(scrolledTo(150));

    expect(scrollTo).toHaveBeenCalledWith({ y: 0, animated: false });
  });

  it("should scroll the sheet back to the top once the iOS keyboard is shown", () => {
    Platform.OS = "ios";
    renderHook(() => useScrollToTopOnIosKeyboard(scrollRef));

    keyboard("keyboardWillShow");
    keyboard("keyboardDidShow");

    expect(scrollTo).toHaveBeenCalledWith({ y: 0, animated: true });
  });

  it("should let the user scroll once the iOS keyboard is shown", () => {
    Platform.OS = "ios";
    const { result } = renderHook(() => useScrollToTopOnIosKeyboard(scrollRef));
    keyboard("keyboardWillShow");
    keyboard("keyboardDidShow");
    scrollTo.mockClear();

    result.current?.(scrolledTo(40));

    expect(scrollTo).not.toHaveBeenCalled();
  });

  it("should let the user scroll after the iOS keyboard hides before it is shown", () => {
    Platform.OS = "ios";
    const { result } = renderHook(() => useScrollToTopOnIosKeyboard(scrollRef));
    keyboard("keyboardWillShow");
    keyboard("keyboardWillHide");

    result.current?.(scrolledTo(40));

    expect(scrollTo).not.toHaveBeenCalled();
  });

  it("should leave the scroll position to Android", () => {
    Platform.OS = "android";
    const { result } = renderHook(() => useScrollToTopOnIosKeyboard(scrollRef));

    expect(result.current).toBeUndefined();
    expect(listeners.size).toBe(0);
  });
});
