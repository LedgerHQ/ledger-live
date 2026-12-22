import { useEffect, useState } from "react";
import { Keyboard, type PlatformOSType } from "react-native";

export type KeyboardEventTiming = "will" | "did";

export type UseKeyboardVisibleOptions = Readonly<{
  eventTiming?: KeyboardEventTiming;
}>;

export type KeyboardVisibility = Readonly<{
  isKeyboardVisible: boolean;
  keyboardHeight: number;
}>;

const IOS_KEYBOARD_GAP = 32;

export function resolveKeyboardBottomOffset({
  isKeyboardVisible,
  keyboardHeight,
  platform,
}: Readonly<{
  isKeyboardVisible: boolean;
  keyboardHeight: number;
  platform: PlatformOSType;
}>): number {
  if (!isKeyboardVisible) {
    return 0;
  }

  if (platform === "ios") {
    return keyboardHeight + IOS_KEYBOARD_GAP;
  }

  return keyboardHeight;
}

export function useKeyboardVisible({
  eventTiming = "did",
}: UseKeyboardVisibleOptions = {}): KeyboardVisibility {
  const [isKeyboardVisible, setKeyboardVisible] = useState(() => Keyboard.isVisible());
  const [keyboardHeight, setKeyboardHeight] = useState(() =>
    Keyboard.isVisible() ? (Keyboard.metrics()?.height ?? 0) : 0,
  );

  useEffect(() => {
    const showEvent = eventTiming === "will" ? "keyboardWillShow" : "keyboardDidShow";
    const hideEvent = eventTiming === "will" ? "keyboardWillHide" : "keyboardDidHide";
    const keyboardDidShowListener = Keyboard.addListener(showEvent, event => {
      setKeyboardVisible(true);
      setKeyboardHeight(event.endCoordinates.height);
    });
    const keyboardDidHideListener = Keyboard.addListener(hideEvent, () => {
      setKeyboardVisible(false);
      setKeyboardHeight(0);
    });

    return () => {
      keyboardDidHideListener.remove();
      keyboardDidShowListener.remove();
    };
  }, [eventTiming]);

  return { isKeyboardVisible, keyboardHeight };
}
