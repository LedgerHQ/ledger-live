import { useSyncExternalStore } from "react";
import { Keyboard, Platform } from "react-native";

/**
 * Height of the open Android keyboard, `0` elsewhere or while `isEnabled` is false.
 *
 * Android reports `imeInsets.bottom - systemBarInsets.bottom` (see RN's `ReactRootView`), so the
 * height only reaches the top of the system bars: add the bottom safe area to clear the keyboard.
 */
export function useAndroidKeyboardHeight(isEnabled = true): number {
  const isActive = isEnabled && Platform.OS === "android";
  return useSyncExternalStore(
    isActive ? subscribeToKeyboard : subscribeToNothing,
    isActive ? readOpenKeyboardHeight : readNoKeyboard,
  );
}

function subscribeToKeyboard(onChange: () => void): () => void {
  const shown = Keyboard.addListener("keyboardDidShow", onChange);
  const hidden = Keyboard.addListener("keyboardDidHide", onChange);
  return () => {
    shown.remove();
    hidden.remove();
  };
}

function subscribeToNothing(): () => void {
  return () => {};
}

function readNoKeyboard(): number {
  return 0;
}

/** Floating keyboards report a negative height. */
function readOpenKeyboardHeight(): number {
  return Math.max(0, Keyboard.metrics?.()?.height ?? 0);
}
