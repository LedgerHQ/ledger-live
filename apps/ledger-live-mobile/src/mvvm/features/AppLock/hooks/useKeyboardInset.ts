import { useEffect, useState } from "react";
import { Keyboard, Platform, useWindowDimensions } from "react-native";

/** Window bottom to keyboard top; starts from `Keyboard.metrics()` so a screen mounted with the keyboard up pads itself. */
export function useKeyboardInset(): number {
  const { height } = useWindowDimensions();
  const [keyboardTop, setKeyboardTop] = useState(() => Keyboard.metrics()?.screenY);

  useEffect(() => {
    const isIOS = Platform.OS === "ios";
    const show = Keyboard.addListener(
      isIOS ? "keyboardWillShow" : "keyboardDidShow",
      ({ endCoordinates }) => setKeyboardTop(endCoordinates.screenY),
    );
    const hide = Keyboard.addListener(isIOS ? "keyboardWillHide" : "keyboardDidHide", () =>
      setKeyboardTop(undefined),
    );

    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  return keyboardTop === undefined ? 0 : Math.max(0, height - keyboardTop);
}
