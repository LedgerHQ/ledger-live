import { useSyncExternalStore } from "react";
import { Keyboard, Platform, type EmitterSubscription, type KeyboardEvent } from "react-native";

/**
 * Height of the open keyboard as RN reports it, `0` while it is closed or `isEnabled` is false.
 *
 * iOS measures from the screen bottom. Android reports `imeInsets.bottom - systemBarInsets.bottom`
 * (see RN's `ReactRootView`), so there the height only reaches the top of the system bars.
 */
export function useKeyboardHeight(isEnabled: boolean): number {
  return useSyncExternalStore(
    isEnabled ? keyboardHeightStore.subscribe : subscribeToNothing,
    isEnabled ? keyboardHeightStore.getSnapshot : readNoKeyboard,
  );
}

const IOS_SHOW_EVENTS = ["keyboardWillShow", "keyboardDidShow"] as const;
const IOS_HIDE_EVENTS = ["keyboardWillHide", "keyboardDidHide"] as const;
const ANDROID_SHOW_EVENTS = ["keyboardDidShow"] as const;
const ANDROID_HIDE_EVENTS = ["keyboardDidHide"] as const;

const keyboardHeightStore = createKeyboardHeightStore();

/** iOS follows the `Will` events like gorhom, and its `Did` events correct a seed taken mid-animation. */
function createKeyboardHeightStore() {
  let height = 0;
  const listeners = new Set<() => void>();
  let subscriptions: EmitterSubscription[] = [];

  const setHeight = (next: number) => {
    if (next === height) return;
    height = next;
    listeners.forEach(listener => listener());
  };

  const subscribe = (listener: () => void) => {
    if (listeners.size === 0) {
      height = readOpenKeyboardHeight();
      const showEvents = Platform.OS === "ios" ? IOS_SHOW_EVENTS : ANDROID_SHOW_EVENTS;
      const hideEvents = Platform.OS === "ios" ? IOS_HIDE_EVENTS : ANDROID_HIDE_EVENTS;
      subscriptions = [
        ...showEvents.map(name =>
          Keyboard.addListener(name, event => setHeight(reportedHeight(event))),
        ),
        ...hideEvents.map(name => Keyboard.addListener(name, () => setHeight(0))),
      ];
    }
    listeners.add(listener);

    return () => {
      listeners.delete(listener);
      if (listeners.size > 0) return;
      subscriptions.forEach(subscription => subscription.remove());
      subscriptions = [];
    };
  };

  const getSnapshot = () => (listeners.size > 0 ? height : readOpenKeyboardHeight());

  return { subscribe, getSnapshot };
}

function subscribeToNothing(): () => void {
  return () => {};
}

function readNoKeyboard(): number {
  return 0;
}

function readOpenKeyboardHeight(): number {
  return clampHeight(Keyboard.metrics?.()?.height);
}

function reportedHeight(event: KeyboardEvent): number {
  return clampHeight(event.endCoordinates.height);
}

/** Floating keyboards report a negative height. */
function clampHeight(height = 0): number {
  return Math.max(0, height);
}
