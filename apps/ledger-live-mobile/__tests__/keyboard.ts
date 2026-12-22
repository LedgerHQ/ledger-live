import {
  Keyboard,
  KeyboardAvoidingView,
  StyleSheet,
  type EmitterSubscription,
  type KeyboardEvent,
} from "react-native";
import type { ReactTestInstance } from "react-test-renderer";
import { getDefaultHeaderHeight } from "@react-navigation/elements";
import { act, fireEvent } from "@tests/test-renderer";

export const WINDOW_HEIGHT = 800;
export const KEYBOARD_HEIGHT = 300;
const KEYBOARD_TOP = WINDOW_HEIGHT - KEYBOARD_HEIGHT;

type KeyboardListener = (event: KeyboardEvent) => void;

export function mockKeyboard() {
  const listeners = new Map<string, Set<KeyboardListener>>();
  jest.spyOn(Keyboard, "addListener").mockImplementation((eventName, listener) => {
    const eventListeners = listeners.get(eventName) ?? new Set<KeyboardListener>();
    eventListeners.add(listener);
    listeners.set(eventName, eventListeners);
    return {
      remove: () => eventListeners.delete(listener),
    } as unknown as EmitterSubscription;
  });

  const emit = async (eventNames: readonly string[], event: KeyboardEvent) => {
    await act(async () => {
      eventNames.forEach(eventName =>
        listeners.get(eventName)?.forEach(listener => listener(event)),
      );
    });
  };

  return {
    show: () =>
      emit(["keyboardDidShow", "keyboardWillShow"], {
        endCoordinates: { screenX: 0, screenY: KEYBOARD_TOP, width: 400, height: KEYBOARD_HEIGHT },
      } as KeyboardEvent),
    hide: () =>
      emit(["keyboardDidHide", "keyboardWillHide"], {
        endCoordinates: { screenX: 0, screenY: WINDOW_HEIGHT, width: 400, height: 0 },
      } as KeyboardEvent),
  };
}

export function mockKeyboardEvents() {
  return mockKeyboard().show;
}

function findKeyboardAvoidingView(element: ReactTestInstance): ReactTestInstance {
  for (let node: ReactTestInstance | null = element; node; node = node.parent) {
    if (node.type === KeyboardAvoidingView) return node;
  }
  throw new Error("No KeyboardAvoidingView around the element: the keyboard covers it");
}

function findLaidOutFrame(avoidingView: ReactTestInstance): ReactTestInstance {
  const [frame] = avoidingView.findAll(
    node => typeof node.type === "string" && typeof node.props.onLayout === "function",
  );
  return frame;
}

export function nativeStackHeaderHeight(): number {
  return getDefaultHeaderHeight({ width: 400, height: WINDOW_HEIGHT }, false, 0);
}

export type AvoidingViewPlacement = Readonly<{
  layoutTop?: number;
  windowTop?: number;
}>;

type MeasureInWindow = (callback: (x: number, y: number) => void) => void;

function placeInWindow(avoidingView: ReactTestInstance, windowTop: number): (() => void) | null {
  const probe = avoidingView
    .findAll(node => node.props.testID === "keyboard-view-window-probe")
    .find(node => typeof node.instance?.measureInWindow === "function");
  if (!probe) return null;
  const measureInWindow = jest.mocked<MeasureInWindow>(probe.instance.measureInWindow);
  measureInWindow.mockImplementation(callback => callback(0, windowTop));
  return () => measureInWindow.mockReset();
}

export async function keyboardLiftAround(
  element: ReactTestInstance,
  showKeyboard: () => Promise<void>,
  placement: number | AvoidingViewPlacement = 0,
): Promise<number> {
  const { layoutTop = 0, windowTop = layoutTop } =
    typeof placement === "number" ? { windowTop: placement } : placement;
  const avoidingView = findKeyboardAvoidingView(element);
  const frameHeight = WINDOW_HEIGHT - windowTop;
  const resetPlaceInWindow = placeInWindow(avoidingView, windowTop);
  await act(async () => {
    fireEvent(findLaidOutFrame(avoidingView), "layout", {
      persist: () => undefined,
      nativeEvent: { layout: { x: 0, y: layoutTop, width: 400, height: frameHeight } },
    });
  });

  await showKeyboard();
  resetPlaceInWindow?.();

  const style = StyleSheet.flatten(findLaidOutFrame(avoidingView).props.style) ?? {};
  if (typeof style.height === "number") return frameHeight - style.height;
  return typeof style.paddingBottom === "number" ? style.paddingBottom : 0;
}
