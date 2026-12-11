import { type RefObject, useCallback, useEffect, useRef } from "react";
import {
  Keyboard,
  Platform,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type ScrollView,
} from "react-native";

type ScrollHandler = (event: NativeSyntheticEvent<NativeScrollEvent>) => void;

/**
 * UIKit scrolls the focused input into view while the sheet still rises over the keyboard, which
 * leaves the input under the sticky header once the sheet has room for all of its content. Returns
 * the `onScroll` that keeps the sheet at the top while the keyboard rises, `undefined` off iOS.
 */
export function useScrollToTopOnIosKeyboard(
  scrollRef: RefObject<ScrollView | null>,
): ScrollHandler | undefined {
  const isKeyboardRisingRef = useRef(false);

  useEffect(() => {
    if (Platform.OS !== "ios") return;

    const willShow = Keyboard.addListener("keyboardWillShow", () => {
      isKeyboardRisingRef.current = true;
    });
    const didShow = Keyboard.addListener("keyboardDidShow", () => {
      isKeyboardRisingRef.current = false;
      scrollRef.current?.scrollTo({ y: 0, animated: true });
    });
    const willHide = Keyboard.addListener("keyboardWillHide", () => {
      isKeyboardRisingRef.current = false;
    });
    return () => {
      willShow.remove();
      didShow.remove();
      willHide.remove();
    };
  }, [scrollRef]);

  const keepAtTopWhileKeyboardRises = useCallback<ScrollHandler>(
    event => {
      if (isKeyboardRisingRef.current && event.nativeEvent.contentOffset.y > 0) {
        scrollRef.current?.scrollTo({ y: 0, animated: false });
      }
    },
    [scrollRef],
  );

  return Platform.OS === "ios" ? keepAtTopWhileKeyboardRises : undefined;
}
